'use strict';
// Compact local slots without changing the simulation or export format.
// A stream of UTF-16 literals interspersed with two-code-unit LZ77 matches
// is safe in JSON and localStorage, and can be flushed synchronously on hide.
const realmStorage=(()=>{
  const marker=0xe000,escape=0xffff,limit=16*1024*1024;
  function stringOf(buf,n){
    let text='';
    for(let i=0;i<n;i+=8192)text+=String.fromCharCode.apply(null,buf.subarray(i,Math.min(n,i+8192)));
    return text
  }
  function save(world){
    const src=world.save();
    if(src.length<(world.realms?750000:155000)||src.length>limit)return src;
    // A match covers 4–514 characters at a distance of 1–524288.
    // Literal characters in the reserved range follow a single escape.
    const last=new Uint32Array(131072),out=new Uint16Array(src.length*2);
    let n=0;
    for(let i=0;i<src.length;){
      const ch=src.charCodeAt(i),hash=((ch*251+src.charCodeAt(i+1))*197+src.charCodeAt(i+2)*11+src.charCodeAt(i+3))&131071;
      const p=last[hash]-1,d=i-p;
      last[hash]=i+1;
      if(p>=0&&d<=524288&&src.charCodeAt(p)===ch){
        let len=1;
        const max=Math.min(514,src.length-i);
        while(len<max&&src.charCodeAt(i+len)===src.charCodeAt(p+len))len++;
        if(len>=4){
          out[n++]=marker+((len-4)<<4)+((d-1)>>>15);
          out[n++]=32+((d-1)&32767);i+=len;continue
        }
      }
      if(ch>=marker)out[n++]=escape;
      out[n++]=ch;i++
    }
    const data=JSON.stringify({time:world.time,seed:world.seed,plane:world.plane,sz:src.length,lz1:stringOf(out,n)});
    return data.length<src.length?data:src
  }
  function decode({sz,lz1}){
    const bad=()=>{throw Error('存档压缩数据不完整')};
    if(!Number.isInteger(sz)||sz<1||sz>limit||typeof lz1!=='string')bad();
    const out=new Uint16Array(sz);
    let n=0;
    for(let i=0;i<lz1.length;i++){
      const ch=lz1.charCodeAt(i);
      if(ch<marker)out[n++]=ch;
      else if(ch===escape){
        if(++i>=lz1.length||lz1.charCodeAt(i)<marker)bad();
        out[n++]=lz1.charCodeAt(i)
      }else{
        const len=((ch-marker)>>>4)+4,lo=lz1.charCodeAt(++i)-32;
        const d=((ch&15)<<15)+lo+1;
        if(!(lo>=0&&lo<32768)||d>n||n+len>sz)bad();
        for(let j=0;j<len;j++,n++)out[n]=out[n-d]
      }
    }
    if(n!==sz)bad();
    return stringOf(out,n)
  }
  return {save,decode}
})();
if(typeof module!=='undefined')module.exports=realmStorage;
else World.unpackSlot=realmStorage.decode;

;
'use strict';
// Offline trial generators and the running game must address the same slots.
const humanSlotPrefix='lingjing.human';
function worldSlotKey(n,prefix=humanSlotPrefix){
  return prefix+'.v1'+(n===1?'':'.'+n)
}
if(typeof module!=='undefined')module.exports={worldSlotKey};

// Keep the synchronous path for pagehide. If the shared storage quota is
// exhausted, commit the worlds and active slot together in a local database.
function createSlotStore(prefix,keys){
  const active=prefix+'.active',cache=new Map();
  let db,opening,usingDB=false;
  function open(){
    if(db)return Promise.resolve(db);
    if(!opening)opening=new Promise((resolve,reject)=>{
      const request=indexedDB.open('lingjing.slots',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('worlds');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        db=request.result;
        db.onversionchange=()=>{db.close();db=null};
        db.onclose=()=>{db=null};
        resolve(db)
      }
    }).finally(()=>{opening=null});
    return opening
  }
  async function restore(){
    if(typeof indexedDB==='undefined')return;
    const database=await open();
    await new Promise((resolve,reject)=>{
      const tx=database.transaction('worlds');
      for(const key of [active,...keys]){
        const req=tx.objectStore('worlds').get(key);
        req.onsuccess=()=>{if(req.result!==undefined)cache.set(key,req.result)}
      }
      tx.oncomplete=()=>{usingDB=cache.has(active);resolve()};
      tx.onabort=()=>reject(tx.error)
    })
  }
  function commit(database,entries){
    usingDB=true;
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('worlds','readwrite');
      tx.onabort=()=>reject(tx.error);
      tx.oncomplete=()=>{
        for(const [key,value] of entries)cache.set(key,value);
        resolve()
      };
      for(const [key,value] of entries)tx.objectStore('worlds').put(value,key)
    })
  }
  function write(entries){
    if(!usingDB){
      const undo=[];
      try{
        for(const [key,value] of entries){
          const old=localStorage.getItem(key);
          if(old===value)continue;
          localStorage.setItem(key,value);
          undo.push([key,old])
        }
        return
      }catch(error){
        for(const [key,old] of undo.reverse()){
          if(old===null)localStorage.removeItem(key);
          else localStorage.setItem(key,old)
        }
        if(error.name!=='QuotaExceededError'&&error.name!=='NS_ERROR_DOM_QUOTA_REACHED')throw error
      }
    }
    // Leave the pre-existing local slots intact, including other editions.
    return db?commit(db,entries):open().then(database=>commit(database,entries))
  }
  return {restore,write,get usingDB(){return usingDB},
    getItem:key=>cache.get(key)??localStorage.getItem(key)}
}

;
'use strict';
// The painting is derived from the seed and the existing seven elevations.
// It never consumes a simulation roll or adds anything to a saved world.
const terrainArt=(()=>{
  const sheet=document.getElementById('scenery'),clouds=document.getElementById('clouds'),atlas=document.getElementById('realmArt');
  const rifts=document.getElementById('riftArt');
  // The artist's three rows have unequal margins. Anchor each cutout at
  // the base rather than forcing the actors and buildings into one size.
  const frames=[[5,26,412,366],[427,7,399,398],[838,9,412,388],
    [8,415,381,375],[419,413,396,373],[833,424,410,363],
    [30,793,355,430],[410,799,427,417],[837,797,410,422],
    [51,3,325,386],[420,3,399,386],[888,3,314,386],
    [16,425,356,397],[378,417,403,407],[838,415,406,412],
    [0,835,385,406],[411,902,420,244],[840,886,405,315]];
  function sprite(g,id,x,y,size){
    const source=id<9?atlas:rifts;
    if(!source?.complete||!source.naturalWidth)return false;
    const [sx,sy,sw,sh]=frames[id],ratio=size/Math.max(sw,sh);
    g.drawImage(source,sx,sy,sw,sh,x-sw*ratio/2,y-sh*ratio,sw*ratio,sh*ratio);
    return true
  }
  const ready=()=>sheet.complete&&sheet.naturalWidth>0;
  // Four columns per row. Cliffs, evergreens, flowering trees, buildings,
  // alternate ridges, ground cover and waterside plants, in that order.
  const regions=[
    {name:'青禾原',sun:[182,211,119],shade:[110,172,95],trees:[5,5,4],peak:0},
    {name:'苍竹海',sun:[136,206,147],shade:[59,149,117],trees:[6,4,6,5],peak:0},
    {name:'霜华岭',sun:[230,246,248],shade:[143,190,211],trees:[7],peak:1},
    {name:'丹霞谷',sun:[246,193,117],shade:[215,132,79],trees:[9,9,10],peak:2},
    {name:'十里桃源',sun:[240,221,169],shade:[199,165,135],trees:[8,27,8,5],peak:3},
    {name:'紫藤境',sun:[204,198,225],shade:[145,143,194],trees:[11,11,8,4],peak:3},
    {name:'金杏洲',sun:[244,222,125],shade:[193,167,81],trees:[10,10,5],peak:2}
  ];
  // Broad climate centres follow the island chains. Seeded distortion breaks
  // up the contours, and the last few cells blend into the surrounding plain.
  const originalCentres=[
    [1,65,76,48,53],[1,259,131,59,39],[1,172,46,32,43],
    [2,113,16,78,45],[2,286,20,54,50],
    [3,225,58,49,42],[3,31,155,42,29],
    [4,128,91,39,43],[4,16,42,33,31],[4,277,95,32,30],
    [5,189,145,49,42],[5,312,57,30,36],
    [6,73,141,46,31],[6,162,80,26,24]
  ];
  function climateCentres(w){
    if(!w.mapVersion||w.plane==='仙'||w.plane==='魔')return originalCentres;
    // Give every landscape a foothold on land, with smaller regions on the flanks.
    const roll=randomStream(Math.imul(w.seed,0x85ebca6b)),areas=[1,2,3,4,5,6];
    for(let i=areas.length-1;i>0;i--){
      const j=Math.floor(roll()*(i+1));
      [areas[i],areas[j]]=[areas[j],areas[i]]
    }
    const out=[];
    w.foundingSites().forEach(([x,y,rx,ry,tilt],i)=>{
      const side=roll()<.5?-1:1,dx=side*Math.cos(tilt)*rx,dy=side*Math.sin(tilt)*rx;
      out.push([areas[i],x-.2*dx,y-.2*dy,rx*.82,ry*1.04]);
      out.push([areas[(i+2)%6],x+.63*dx,y+.63*dy,rx*.55,ry*.81])
    });
    return out
  }
  const water=[[152,235,211],[103,216,203],[65,192,193],[44,169,183],
    [34,150,173],[28,132,161],[26,116,148],[26,103,137],[25,95,129]];
  const cloudSea=[[207,249,255],[179,230,255],[168,208,245],[151,194,238],
    [147,185,233],[147,176,226],[147,173,222],[139,164,220],[127,151,213]];
  const lava=[[255,183,59],[253,117,36],[217,65,20],[171,46,31],
    [133,34,37],[104,29,42],[77,25,43],[57,24,42],[44,20,37]];
  const depth=new Uint8Array(N),zone=new Uint8Array(N),grove=new Float32Array(N);
  let seed,plane,mapVersion,centres,field,last,base,ctx,pixels,version=0;
  // Two distance sweeps, with a slightly higher cost for diagonals. Capping
  // the result also bounds how far a brush stroke can affect the sea.
  const reach=12;
  function depths(land){
    for(let k=0;k<N;k++)depth[k]=land[k]>=3?0:reach*3;
    for(const dir of [1,-1]){
      for(let k=dir>0?0:N-1;k>=0&&k<N;k+=dir){
        if(!depth[k])continue;
        const prev=k-dir*W,x=k%W;
        const left=x!== (dir>0?0:W-1),right=x!== (dir>0?W-1:0);
        let d=left?Math.min(depth[k],depth[k-dir]+3):depth[k];
        if(prev>=0&&prev<N){
          d=Math.min(d,depth[prev]+3);
          if(left)d=Math.min(d,depth[prev-dir]+4);
          if(right)d=Math.min(d,depth[prev+dir]+4)
        }
        depth[k]=d
      }
    }
  }
  function meadow(x,y,k,t,color){
    const f=field;
    const u=x+27*(f(x/28+53,y/24)-.5)+8*(f(x/8,y/8)-.5);
    const v=y+22*(f(x/26,y/23+45)-.5)+7*(f(x/6+11,y/6)-.5);
    let best=0,id=0,second=0,other=0;
    for(const [area,cx,cy,rx,ry] of centres){
      const score=1-((u-cx)/rx)**2-((v-cy)/ry)**2;
      if(score>best){second=best;other=id;best=score;id=area}
      else if(score>second){second=score;other=area}
    }
    const mix=Math.min(1,best*2.15);
    zone[k]=mix>.42?id:0;
    const woods=grove[k]=f(x/13+5,y/11+19)*.76+f(x/5,y/5+9)*.24;
    const q=clamp(.21+(t-4)*.09+(woods-.5)*1.24+.47*(f(x/6+30,y/5)-.5),0,1);
    if(plane==='魔'){
      const heat=f(x/21,y/16+9),fire=Math.max(0,(.075-Math.abs(woods-.47))*13)*(heat>.54?1:0);
      color[0]=76+51*heat-32*q+112*fire;
      color[1]=54+22*heat-23*q+35*fire;
      color[2]=85-18*heat-15*q-27*fire;
      return
    }
    if(plane==='仙'){
      const jade=f(x/32+17,y/27),bloom=f(x/13,y/18+12)>.66;
      color[0]=bloom?242-18*q:203-56*jade-27*q;
      color[1]=bloom?207-18*q:213+28*jade-41*q;
      color[2]=bloom?231-20*q:250-45*jade-27*q;
      return
    }
    const a=regions[0],b=regions[id],d=regions[other];
    const overlap=Math.min(second*2,.5,Math.max(0,.5-(best-second)*1.5));
    for(let c=0;c<3;c++){
      const light=a.sun[c]+(b.sun[c]-a.sun[c]+(d.sun[c]-b.sun[c])*overlap)*mix;
      const dark=a.shade[c]+(b.shade[c]-a.shade[c]+(d.shade[c]-b.shade[c])*overlap)*mix;
      color[c]=light+(dark-light)*q
    }
  }
  function paintCell(land,x,y,color){
    const k=x+y*W,t=land[k],sea=t<3,bytes=pixels.data;
    let r=Math.imul(k+seed,2654435761);
    r^=r>>>16;
    const roll=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
    const grain=field(x/4,y/4+71);
    let shade=(roll()-.5)*8+(grain-.5)*10;
    if(sea){
      const d=depth[k]/3;
      const band=clamp((d<4?d-1:2.5+(d-3)*.52)+(1-t)*.45+grain*.55,0,8);
      const seaRamp=plane==='仙'?cloudSea:plane==='魔'?lava:water;
      const i=Math.floor(band),a=seaRamp[i],b=seaRamp[Math.min(i+1,8)];
      for(let c=0;c<3;c++)color[c]=a[c]+(b[c]-a[c])*(band-i);
      shade+=10*(field(x/21,y/16)-.5)
    }else if(t===3){
      if(plane==='魔'){color[0]=69;color[1]=37;color[2]=51}
      else if(plane==='仙'){color[0]=229;color[1]=242;color[2]=255}
      else{color[0]=236;color[1]=214;color[2]=158}
      shade+=land[k-W]>=4?-12:5
    }else{
      meadow(x,y,k,t,color);
      if(land[k-W]>t)shade-=10;
      if(land[k+W]<t)shade+=8
    }
    // A one-pixel surf line hugs the exact walkable coast. South-facing
    // shores also show the wet, shaded ledge directly beneath the grass.
    const coast=sea&&depth[k]===3,ledge=coast&&land[k-W]>=3;
    const tuft=!sea&&t>3&&roll()<.09;
    const glint=sea?roll()<.105:roll()<.32;
    const at=(roll()*U)|0;
    for(let j=0;j<U;j++)for(let i=0;i<U;i++){
      const p=((y*U+j)*W*U+x*U+i)*4;
      const foam=coast&&((ledge&&j===1)||(j===U-1&&land[k+W]>=3)||
        (i===0&&x>0&&land[k-1]>=3)||(i===U-1&&x<W-1&&land[k+1]>=3));
      let tone=shade;
      if(glint&&j===at&&i<2)tone+=sea?21:13;
      if(tuft&&((i===1&&j<2)||(i===2&&j===1)))tone-=29;
      if(tuft&&i===1&&j===0&&at===1)tone+=73;
      if(plane==='魔'&&(foam||ledge&&j===0)){bytes[p]=255;bytes[p+1]=147+80*grain;bytes[p+2]=42}
      else if(plane==='仙'&&ledge&&j===0){bytes[p]=106;bytes[p+1]=141;bytes[p+2]=196}
      else if(ledge&&j===0){bytes[p]=155;bytes[p+1]=132;bytes[p+2]=98}
      else if(foam){bytes[p]=215+24*grain;bytes[p+1]=255;bytes[p+2]=232}
      else {
        bytes[p]=color[0]+tone;bytes[p+1]=color[1]+tone;
        bytes[p+2]=color[2]+tone*.8
      }
      // Reveal the same repeating ocean inside and outside the world.
      bytes[p+3]=sea?Math.min(255,(reach*3-depth[k])*21.25):255
    }
  }
  function ground(w,change){
    if(!base){
      base=tileCanvas(W*U,H*U);ctx=base.getContext('2d');
      pixels=ctx.createImageData(base.width,base.height)
    }
    if(seed!==w.seed||plane!==w.plane||mapVersion!==w.mapVersion){
      seed=w.seed;plane=w.plane;mapVersion=w.mapVersion;
      centres=climateCentres(w);field=noise(seed+23);last=null
    }
    let x0=W,x1=-1,y0=H,y1=-1,coast=!last;
    if(!last){x0=y0=0;x1=W-1;y1=H-1;last=new Uint8Array(N)}
    else for(let k=0;k<N;k++)if(last[k]!==w.land[k]){
      if((last[k]>=3)!==(w.land[k]>=3))coast=true;
      const x=k%W,y=(k/W)|0;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    }
    if(x1<0)return base;
    last.set(w.land);version++;
    if(coast)depths(last);
    const margin=coast?reach:1;
    x0=Math.max(0,x0-margin);y0=Math.max(0,y0-margin);
    x1=Math.min(W-1,x1+margin);y1=Math.min(H-1,y1+margin);
    if(change)Object.assign(change,{x0,y0,x1,y1,coast});
    const color=[0,0,0];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)paintCell(last,x,y,color);
    ctx.putImageData(pixels,0,0,x0*U,y0*U,(x1-x0+1)*U,(y1-y0+1)*U);
    return base
  }
  function scatter(w,decor,clip){
    const sites=w.sects.concat(w.villages,w.springs);
    if(w.citadel)sites.push(w.citadel);
    if(w.realms){
      for(const r of w.realms.war.fronts)if(!r.gate&&w.gatePoint(r))sites.push(w.gatePoint(r));
      for(const gate of w.gatesHere())sites.push(w.gatePoint(gate))
    }
    const clear=(x,y,margin)=>sites.every(a=>{
      const radius=(a.name?14:5)+margin;
      return (x-a.x)**2+(y-a.y)**2>radius*radius
    });
    // Jittered locations and independent local streams keep unrelated
    // mountains and groves still when a river is painted or a sect is founded.
    for(let step of [10,4])for(let j=0;j<H;j+=step)for(let i=0;i<W;i+=step){
      const r=randomStream(seed+Math.imul(j*W+i+step,2654435761));
      const x=i+Math.floor(step*r()),y=j+Math.floor(step*r());
      if(x>=W||y>=H)continue;
      if(clip&&!clip(x*U,y*U))continue;
      const k=y*W+x,t=w.land[k];
      const area=regions[zone[k]],X=x*U,Y=y*U;
      if(plane==='魔'||plane==='仙'){
        const sky=plane==='仙';
        if(t<4){
          if(sky&&step===10&&t===1&&r()<.055&&clear(x,y,2))decor.push([X,Y,'realm',25+Math.floor(r()*23),6]);
          continue
        }
        if(step===10){
          if(t>=5&&clear(x,y-6,7)&&r()<(sky?.27:.21)){
            const h=Math.floor(30+r()*30);
            if(sky)decor.push([X,Y,'peak',h,r()<.5?17:19]);
            else decor.push([X,Y,'realm',h,7])
          }
        }else if(clear(x,y,-2)&&r()<grove[k]*(sky?.62:.48)){
          const h=12+Math.floor(r()*11);
          if(sky)decor.push([X,Y,'bough',r()<.44?8:r()<.45?11:7,h]);
          else if(r()<.56)decor.push([X,Y,'realm',h,8]);
          else decor.push([X,Y,'realm',h*.7,17])
        }
        continue
      }
      if(t<4){
        if(step===4){
          if(t===2&&depth[k]>=6&&depth[k]<=12&&r()<.06&&clear(x,y,0))decor.push([X,Y,'understory',25,12]);
          if(t===3&&w.land[k-W]>=4&&r()<.38&&clear(x,y,0))decor.push([X,Y,'understory',26,8])
        }
        continue
      }
      if(step===10){
        const ridge=field(x/24+61,y/21)*.65+r()*.35+(t===6?.14:0);
        if(t>=5&&ridge>.60&&clear(x,y-6,7)){
          const h=Math.round(31+25*r()+(t===6?10:0));
          decor.push([X,Y,'peak',h,area.peak+(r()<.43?16:0)])
        }
      }else if(clear(x,y,-3)){
        const density=clamp((grove[k]-.36)*1.75+.12,.065,.82);
        if(r()<density&&clear(x,y,1)){
          decor.push([X,Y,'bough',area.trees[Math.floor(r()*area.trees.length)],13+Math.floor(10*r())])
        }else if(r()<.22){
          const id=zone[k]===1&&r()<.5?24:20+area.peak;
          decor.push([X,Y,'understory',id,7+Math.floor(r()*7)])
        }
      }
    }
  }
  function stamp(g,id,x,y,width,height){
    const s=sheet.naturalWidth/4;
    g.drawImage(sheet,(id%4)*s,Math.floor(id/4)*s,s,s,x-width/2,y-height+2,width,height)
  }
  function prop(g,x,y,type,a,c){
    if(type==='realm')return sprite(g,c,x,y,a);
    if(!ready())return false;
    if(type==='peak'){
      const wide=c===17||c===18;
      stamp(g,c,x,y+(wide?5:0),Math.round(a*(wide?1.28:c===16?.72:.94)),a)
    }else if(type==='understory'){
      stamp(g,a,x,y,c,c)
    }else if(type==='bough'||type==='tree'){
      const id=type==='tree'?(a?8:c?4:5):a,h=type==='tree'?17:c;
      oval(g,x+1,y,Math.round(h*.44),2,'#213e4752');
      stamp(g,id,x,y,id===7||id===6?Math.round(h*.72):h,h)
    }else if(type==='house'||type==='hut'){
      const main=type==='house'&&a;
      const id=main?12:type==='house'?13:a?15:14;
      const width=main?40:id===13?26:20,height=main?36:id===15?25:21;
      oval(g,x+1,y,Math.round(width*.53),3,'#213e4752');
      stamp(g,id,x,y,width,height);
      if(main){
        const dot=pen(g);
        for(const side of [-1,1]){
          const xx=x+side*20;
          dot(xx,y-17,1,18,'#543831');dot(xx-1,y-18,3,2,'#ffda6e');
          dot(xx-2,y-15,5,10,'#25333a');dot(xx-2,y-15,4,9,c);dot(xx-1,y-13,2,3,'#fff5c8')
        }
      }
    }else return false;
    return true
  }
  // The cloud banks live in the margin of the world. Wide and tall screens
  // reveal different stretches of sea without covering playable land.
  function sky(g,t){
    if(plane==='魔')return;
    if(!clouds.complete||!clouds.naturalWidth)return;
    const top=Y(0),bottom=Y(H),left=X(0),right=X(W);
    if(top<0&&bottom>height&&left<0&&right>width)return;
    g.save();g.imageSmoothingEnabled=true;
    const drift=Math.sin(t*.13)*14;
    const cloud=(row,x,y,size,alpha)=>{
      g.globalAlpha=alpha;
      g.drawImage(clouds,0,row?190:30,768,143,x+(row?drift:-drift),y-size*.09,size,size*.186)
    };
    if(top>0){
      const n=Math.min(480,width*.84);
      const fade=Math.min(1,top/48);
      cloud(1,-n*.32,top*.69,n,.72*fade);
      cloud(0,width-n*.64,top*.88,n,.85*fade);
      if(top>100){
        g.globalAlpha=.94*Math.min(1,(top-100)/48);
        for(let j=0;j<3;j++){
          const size=48-8*j,x=width*.56-j*size*1.6+drift;
          const frame=Math.floor(t*2.7+j)%4;
          g.drawImage(clouds,256*(frame===3?1:frame),346,256,147,x,top*.54+j*8,size,size*.58)
        }
      }
    }
    if(bottom<height){
      const n=Math.min(560,width*.9);
      const fade=Math.min(1,(height-bottom)/48);
      cloud(1,-n*.1,bottom+(height-bottom)*.21,n,.8*fade);
      cloud(0,width-n*.77,bottom+(height-bottom)*.55,n,.65*fade)
    }
    if(left>0)cloud(1,left-298,height*.41,320,.74*Math.min(1,left/48));
    if(right<width)cloud(0,right-28,height*.64,348,.74*Math.min(1,(width-right)/48));
    g.restore()
  }
  const skies=new Map();
  function expanse(g,key){
    if(key!=='魔'&&key!=='仙')return;
    if(skies.has(key))return skies.get(key);
    const sky=key==='仙',size=384,base=tileCanvas(size,size),context=base.getContext('2d');
    const pixels=context.createImageData(size,size),data=pixels.data,f=noise(sky?611:973);
    const repeat=(i,j,n)=>f((i%size)*n/size,(j%size)*n/size);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      // Crossfade opposite samples to make the mist repeat without seams.
      const u=i/size,v=j/size;
      const wave=n=>((1-u)*f(u*n,v*n)+u*f((u-1)*n,v*n))*(1-v)+
        ((1-u)*f(u*n,(v-1)*n)+u*f((u-1)*n,(v-1)*n))*v;
      const q=wave(6)*.55+wave(14)*.27+wave(41)*.14+repeat(i,j,88)*.04;
      const k=4*(j*size+i);
      if(sky){
        const a=clamp((q-.28)*2.3,0,1);
        data[k]=111+129*a;data[k+1]=146+104*a;data[k+2]=206+49*a
      }else{
        const a=clamp((q-.37)*3.1,0,1),fire=Math.max(0,1-Math.abs(q-.68)*95);
        data[k]=39+112*a+61*fire;data[k+1]=17+14*a+38*fire;data[k+2]=36+9*a
      }
      data[k+3]=255
    }
    context.putImageData(pixels,0,0);
    const pattern=g.createPattern(base,'repeat');skies.set(key,pattern);return pattern
  }
  return {ground,scatter,prop,ready,sky,sprite,expanse,
    get realmReady(){return !!atlas?.naturalWidth&&!!rifts?.naturalWidth},
    get version(){return version}}
})();

;
'use strict';
const U=3;
// Each square has a 1/16 gutter. Anchor the visible sprite at its feet,
// independent of its aspect ratio and of the caller's canvas transform.
const mapArt=(()=>{
  const frames=new Map();
  function sheet(id,cols,keys){
    const img=document.getElementById(id);
    keys.forEach((key,i)=>frames.set(key,{img,cols,col:i%cols,row:Math.floor(i/cols)}))
  }
  sheet('beastArt',3,['赤焰虎','噬灵狼','玄爪兽','灵宠赤焰虎','灵宠噬灵狼','灵宠玄爪兽','化形赤焰虎','化形噬灵狼','化形玄爪兽']);
  const styles=['剑修','体修','魔修','化形青木妖王'];
  sheet('schoolArt',2,styles);
  const costume=p=>styles[p.school]||(p.origin&&'化形'+p.origin);
  sheet('villageArt',3,['米糕','木器','田地','渡船','驮骡','渡口','矿洞','祠堂','义诊','cave','legacy','immortal']);
  sheet('stageArt',2,['擂台','招徒','演武场','新山门']);
  sheet('wareArt',4,['海盐','山茶','灵芝','青瓷','宝箱','炼器炉','瓷窑','粮袋','战鼓','界碑','矿车','货车']);
  sheet('eventArt',3,['心灯','燃灯','警锣','避险亭','议和案','掌印案','劫云','雨云','药箱','铁镐','斧头','长剑']);
  function ready(key){
    const img=frames.get(key)?.img;
    return !!(img?.complete&&img.naturalWidth)
  }
  function draw(ctx,key,x,y,size,left=false){
    if(!ready(key))return false;
    const {img,cols,col,row}=frames.get(key),s=img.naturalWidth/cols;
    const span=size*8/7;
    ctx.save();ctx.translate(x,y);
    if(left)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
    ctx.drawImage(img,col*s,row*s,s,s,-span/2,-span*15/16,span,span);
    ctx.restore();return true
  }
  return {draw,ready,costume}
})();
function tileCanvas(w,h){
  let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas
}
function pen(g){
  return (x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
}
function oval(g,x,y,w,h,c){
  g.fillStyle=c;
  for(let j=-h;j<=h;j++){
    const l=Math.round(w*Math.sqrt(1-j*j/(h*h)));
    g.fillRect(Math.round(x-l),Math.round(y+j),2*l+1,1)
  }
}
// Older Toy WebViews have arcTo but no roundRect. Keep the same label bounds
// and use the caller's fill, outline and line width in either case.
function drawLabelBox(g,x,y,w,h,r){
  g.beginPath();
  if(typeof g.roundRect==='function')g.roundRect(x,y,w,h,r);
  else{
    const right=x+w,bottom=y+h;
    g.moveTo(x+r,y);
    g.arcTo(right,y,right,bottom,r);
    g.arcTo(right,bottom,x,bottom,r);
    g.arcTo(x,bottom,x,y,r);
    g.arcTo(x,y,right,y,r);
    g.closePath()
  }
  g.fill();g.stroke()
}
function tree(g,x,y,r,pink,pine){
  let b=pen(g),h=6+Math.floor(r()*7);
  oval(g,x+1,y,6,2,'#34554955');b(x-1,y-5,3,6,'#524739');b(x-1,y-4,1,4,'#957246');
  let color=pink?['#844964','#c4647e','#f591a1','#ffc7bb','#ffe3c5']:pine?['#174443','#236154','#36805b','#5a9a62','#91b963']:r()<.5?['#285844','#39774a','#5c9746','#8dbd4f','#c2d65a']:['#1b5442','#2e714e','#479657','#71b751','#add460'];
  for(let j=0;j<3;j++){
    let cy=y-5-j*(pine?4:3),w=(pine?6:5)+Math.floor(h/5)-j*2;
    for(let k=0;k<(pine?6:5);k++){
      let a=pine?Math.max(0,w-k-1):Math.floor(w*Math.sqrt(1-(k/5)**2));
      b(x-a,cy-k,a*2+1,1,color[k?1:0]);
      b(x-a,cy-k,Math.floor(a*1.35),1,color[k>2?3:2]);
      if(r()<.8)b(x-a+1,cy-k,2,1,color[k>1?4:3])
    }
    if(!pine)for(let k=0;k<7;k++)b(x+(r()-.6)*w*2,cy-r()*4,2,2,color[1+Math.floor(r()*3)])
  }
}
function peak(g,x,y,h,r){
  const b=pen(g),w=Math.round(h*.56),lean=(r()-.5)*.42;
  oval(g,x,y,w,5,'#31584555');
  const col=['#254a49','#386360','#487d70','#68977a','#97b781','#c7d49f'];
  let jitter=0;
  for(let j=0;j<h;j++){
    if(j%3===0)jitter=Math.round((r()-.5)*4);
    let a=Math.max(1,Math.floor(w*(1-j/h)**.74)+jitter),xx=x+Math.floor(lean*j);
    b(xx-a,y-j,a*2+1,1,col[0]);
    b(xx-a+1,y-j,a*1.65,1,col[1]);
    b(xx-a+1,y-j,a*1.18,1,col[2]);
    b(xx-a+1,y-j,a*.7,1,col[3]);
    if(j>h*.79||j%13<3)b(xx-a,y-j,a*.55,1,col[4]);
    if(j>h*.89)b(xx-a,y-j,a+1,1,col[5]);
    if(j%8<4)b(xx+Math.floor(a*.45),y-j,2,1,col[2])
  }
  for(let i=-2;i<=2;i++)if(r()<.68)tree(g,x+w*i*.41,y+Math.round(r()*4),r,false,true)
}
function house(g,x,y,big,accent){
  const b=pen(g),w=big?14:8,h=big?10:7;
  oval(g,x+2,y,w+4,3,'#284f4555');
  b(x-w-2,y-1,w*2+5,3,'#726354');b(x-w-1,y-2,w*2+3,2,'#d9ccb0');
  for(let j=0;j<(big?2:1);j++){
    let a=w-j*5,oy=y-j*11,roof=oy-h;
    b(x-a,roof,2*a+1,h,'#793e30');b(x-a+1,roof,2*a-1,h-2,'#f6d49b');
    for(let k=-a;k<=a;k+=4){b(x+k,roof,2,h,'#933e2f');b(x+k,roof,1,h,'#d86539')}
    b(x-2,oy-6,5,6,'#462f31');b(x-1,oy-6,1,6,'#905235');
    for(let n=0;n<7;n++){
      let l=a+4-Math.floor(n*1.35);
      b(x-l,roof-n,2*l+1,1,['#182f38','#275161','#326478','#214653','#2c5764','#397381','#71a499'][n]);
      for(let k=-l+1;k<l;k+=4)if(n>1)b(x+k,roof-n,1,1,'#52929a')
    }
    for(let side of [-1,1]){
      b(x+(a+4)*side-1,roof-3,3,3,'#204354');b(x+(a+5)*side,roof-4,1,2,'#d2be79');
      b(x+(a-1)*side-1,roof+1,3,4,'#bf3327');b(x+(a-1)*side,roof+2,1,3,'#ffb231')
    }
    b(x-a+3,roof-7,2*a-5,1,'#ffcf76');
    if(big)b(x-3,roof+1,7,2,accent)
  }
  if(big){
    b(x,y-32,1,6,'#673e38');b(x,y-33,2,2,'#ffdc74');
    b(x-6,y-1,13,1,'#fff1cc');b(x-7,y+1,15,1,'#e7daae');
    for(let side of [-1,1]){
      let X=x+side*20;b(X,y-17,1,18,'#543831');b(X-1,y-18,3,2,'#ffda6e');
      b(X+1,y-15,5,10,'#404148');b(X+1,y-15,4,9,accent);b(X+2,y-13,2,3,'#fff5c8')
    }
  }
}
// Paint ash and fractured rock into the background, below intact homes and roads.
// The terrain layer must never draw from the simulation's random stream.
function battleGround(w,g,b,decor,visible){
  if(!w.scars.length)return;
  const affected=new Set();
  for(const h of w.scars){
    // Painting can leave a disconnected fragment far from the new centre.
    if(visible&&!h.cells.some(([k])=>visible(k%W*U,Math.floor(k/W)*U)))continue;
    const growing=h.until-w.year<=4,cold=h.kind==='冰裂',divine=h.kind==='帝陨'||h.kind==='仙陨';
    const colors=growing?['#77774a','#97855b','#97a459','#87a65a']:
      cold?['#35475b','#4a7185','#6aa2af','#86c5ca']:
      divine?['#43334a','#5b4962','#835f64','#b8896b']:['#48363a','#5b4141','#87594b','#aa7956'];
    const r=randomStream(w.seed+index(h.x,h.y)+h.year);
    for(const [k] of h.cells){
      const dx=k%W,dy=Math.floor(k/W),x=dx*U,y=dy*U;
      const radius=Math.hypot(dx+.5-h.x,dy+.5-h.y)/h.r;
      const band=clamp(Math.floor(radius*3+r()-.6),0,3);
      affected.add(k);
      b(x,y,U,U,colors[band]+(radius>.75?'95':'d4'));
      b(x+Math.floor(r()*2),y+Math.floor(r()*3),2,1,colors[Math.max(0,band-1)]+'98');
      if(r()<.14)b(x+1,y+1,1,1,growing?'#d5e781':cold?'#edffff':divine?'#ffcb78':'#ca875a');
      if(growing&&r()<.19){
        b(x,y-1,3,2,'#3a693d');b(x+1,y-2,1,2,'#9fd453');b(x+2,y-1,1,1,'#d1d65c')
      }
    }
    const x=Math.floor(h.x*U),y=Math.floor(h.y*U);
    for(let n=0;n<5;n++){
      const angle=n*1.27+.4;
      for(let j=1;j<h.r*2.1;j++){
        const px=Math.floor(x+Math.cos(angle)*j+r()*1.6),py=Math.floor(y+Math.sin(angle)*j+r());
        if(!affected.has(index(px/U,py/U)))continue;
        b(px,py,j<8?3:2,1,growing?'#617241':cold?'#bfe8ef':divine?'#dda067':'#382f32')
      }
    }
  }
  for(let i=decor.length-1;i>=0;i--){
    const [x,y]=decor[i];
    if(affected.has(index(x/U,y/U)))decor.splice(i,1)
  }
}
// Only the current bake is retained. The same canvas can be reused across
// worlds, changes to the sprite sheets, and independent terrain previews.
const landscapeCache=new WeakMap();
function landscapePatch(w,canvas){
  const old=landscapeCache.get(canvas),change={};
  const version=terrainArt.version,base=terrainArt.ground(w,change);
  const fields=new Map(),paths=w.villages.map(v=>tributePath(w,v,fields));
  // A different road can redirect a tribute path on the far side of the map.
  const layout=JSON.stringify([terrainArt.ready(),mapArt.ready('田地'),mapArt.ready('演武场'),w.plane,
    terrainArt.realmReady,w.citadel?.x,w.citadel?.y,w.riftAt?.(),paths,
    w.sects.map(s=>[s.x,s.y,s.stage,s.color,s.ruin,s.name,s.vanished]),
    w.villages.map(v=>[v.x,v.y,v.level,v.craft,v.grove,v.farm,v.shore,v.name]),
    w.springs.map(v=>[v.x,v.y,v.name])]);
  const scars=new Map();
  for(const h of w.scars)scars.set(h,{cells:h.cells,x:h.x,y:h.y,growing:h.until-w.year<=4});
  landscapeCache.set(canvas,{w,version:terrainArt.version,layout,scars});
  const result={base,paths};
  if(!old||old.w!==w||old.version!==version||old.layout!==layout||!terrainArt.ready())return result;
  let {x0=W,y0=H,x1=-1,y1=-1}=change;
  // Changing a sect's footprint also changes the seeded road colours for
  // subsequent sects. Repaint all of them if a coastline edit can reach one.
  if(change.coast&&w.sects.some(s=>s.x>=x0-15&&s.x<=x1+15&&s.y>=y0-10&&s.y<=y1+10))return result;
  function include(cells){
    for(const [k] of cells){
      const x=k%W,y=Math.floor(k/W);
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
    }
  }
  for(const [h,a] of old.scars){
    const b=scars.get(h);
    if(b&&a.cells===b.cells&&a.x===b.x&&a.y===b.y&&a.growing===b.growing)continue;
    include(a.cells);if(b)include(b.cells)
  }
  for(const [h,b] of scars)if(!old.scars.has(h))include(b.cells);
  if(x1<0)return {...result,unchanged:true};
  // Include the full footprint of any tree or peak that appeared or vanished.
  // Also replay props outside the clip that can overhang its edges.
  const pad=72,left=Math.max(0,x0*U-pad),right=Math.min(W*U,(x1+1)*U+pad);
  const top=Math.max(0,y0*U-pad),bottom=Math.min(H*U,(y1+1)*U+pad);
  const visible=(x,y)=>x>=left-pad&&x<=right+pad&&y>=top-pad&&y<=bottom+pad;
  return {base,paths,visible,rect:[left,top,right-left,bottom-top]}
}
function landscape(w,canvas){
  // Bake the illustrated props at double resolution. World coordinates, hit
  // tests and all moving sprites continue to use the original pixel units.
  canvas??=tileCanvas(W*U*2,H*U*2);
  const {base,paths,visible,rect,unchanged}=landscapePatch(w,canvas);
  if(unchanged)return canvas;
  const g=canvas.getContext('2d'),b=pen(g),decor=[];
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  if(rect){
    g.save();g.beginPath();g.rect(...rect);g.clip();
    g.clearRect(...rect);g.drawImage(base,...rect,...rect)
  }else{
    g.globalCompositeOperation='copy';g.drawImage(base,0,0);
    g.globalCompositeOperation='source-over'
  }
  g.imageSmoothingEnabled=true;
  terrainArt.scatter(w,decor,visible);
  battleGround(w,g,b,decor,visible);
  let r=randomStream(w.seed+1729);
  for(const path of paths)for(const at of path){
    const x=at%W*U+1,y=Math.floor(at/W)*U+1;
    if(visible&&!visible(x,y))continue;
    b(x-1,y-1,3,3,'#b6925890');b(x,y-1,2,2,'#ffdb90bf')
  }
  for(const v of w.villages)hamlet(g,v,decor);
  for(let s of w.sects){
    if(s.vanished)continue;
    let x=Math.floor(s.x*U),y=Math.floor(s.y*U);
    const show=!visible||visible(x,y);
    for(let [i,j] of [[-33,-10],[33,-13],[-26,20],[29,21],[0,0]]){
      if(!w.dry(s.x+i/U,s.y+j/U))continue;
      for(let t=0;t<40;t++){
        let a=x+i*t/40,b0=y+7+(j-7)*t/40+Math.sin(t*.14)*2;
        if(w.dry(a/U,b0/U)){
          const color=r()<.3?'#d3bb72':'#e5cf87';
          if(show)oval(g,Math.round(a),Math.round(b0),3,2,color)
        }
      }
      if(!show)continue;
      if(!s.ruin&&s.stage>=1&&i===-33)decor.push([x+i,y+j,'hut',true]);
      else if(!s.ruin&&s.stage>=2&&i===33){
        if(!mapArt.draw(g,'演武场',x+i,y+j+7,27)){
          oval(g,x+i,y+j,13,7,'#866040');oval(g,x+i,y+j,11,6,'#f1d799');
          oval(g,x+i,y+j,8,4,'#ba6947');oval(g,x+i,y+j,6,3,'#f1d799')
        }
        b(x+i-11,y+j-10,2,11,'#78373a');b(x+i-10,y+j-10,6,4,s.color)
      }else decor.push([x+i,y+j,s.ruin?'rock':'house',i===0,s.color])
    }
    if(!show)continue;
    for(let i of [-1,1])for(let j of [-1,1]){
      if(w.dry(s.x+i*13,s.y+j*8))decor.push([x+i*40,y+j*25,'tree',true,false])
    }
    if(!s.ruin)for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
      const X=x+45+i*6,Y=y+6+j*3;
      if(w.dry(X/U,Y/U)){b(X,Y,6,3,'#956b39');b(X,Y,5,2,'#f3c74a');b(X+2,Y,2,1,'#ffea76')}
    }
  }
  decor.sort((a,b)=>a[1]-b[1]);
  for(let [x,y,type,a,c] of decor){
    if(visible&&!visible(x,y))continue;
    if(terrainArt.prop(g,x,y,type,a,c))continue;
    r=randomStream(w.seed+Math.imul(x+W*U*y,2654435761));
    if(type==='bough')tree(g,x,y,r,a===8||a===11,a===4||a===7);
    if(type==='tree')tree(g,x,y,r,a,c);
    if(type==='peak')peak(g,x,y,a,r);
    if(type==='house')house(g,x,y,a,c);
    if(type==='hut')cottage(g,x,y,a);
    if(type==='stall')marketStall(g,x,y,a);
    if(type==='rock'){b(x-3,y-2,6,4,'#57776b');b(x-2,y-3,4,3,'#a7b59a');b(x-1,y-3,2,1,'#d9d5aa')}
  }
  if(rect)g.restore();
  return canvas
}
// One standing cutout per outfit. The foot anchor is (64,120) in each 128px cell.
const figures=document.getElementById('figures');
function outfit(p){
  if(p.home)return p.age<12?11:p.duty?.market?9:p.duty?.to?10:8;
  if(p.school!=null)return [0,3,1,4][p.school];
  return p.team?(p.team-1)%7:7
}
function drawOutfit(ctx,id,x,y,size){
  const s=figures.naturalWidth/4;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
  ctx.drawImage(figures,id%4*s,Math.floor(id/4)*s,s,s,x-size/2,y-15*size/16,size,size)
}
function figureSize(p){
  return p.home?(p.age<12?.52:.74):1
}
function flightHeight(p,t){
  return p.rank>=3&&!p.beast&&!p.hellhound?3+Math.sin(t*3+p.uid)*.8:0
}
// Wearable job cues share the pose and facing of the cutout.
function figureTrim(g,p,color){
  const j=p.job;
  if(j?.rob||j?.spy||j?.pardon||j?.plot){
    const trim=j.rob?'#ff5140':j.pardon?'#71f9ed':'#e48bff';
    g.fillStyle=j.rob?'#862538':'#2c183b';
    g.beginPath();g.moveTo(-2,-8.7);g.lineTo(1.8,-8.7);
    g.lineTo(1.4,-7.5);g.lineTo(.3,-7);g.lineTo(-2,-8);g.fill();
    g.fillStyle=trim;g.fillRect(-2.4,-8.6,1.3,.55);
    if(j.rob){
      g.fillRect(-5,-8.1,3.5,.7);g.fillRect(-6.5,-8.7,2.3,.7)
    }
  }else if(j?.front&&!j.cargo||j?.recoverGoods||p.duty?.guardFor){
    g.fillStyle=j?.front&&j.front!==p.uid?color:'#ffcd60';
    g.fillRect(-2.1,-5.5,4,.7);g.fillRect(-2.1,-5,.75,2)
  }
}
// Cache one dyed cutout per costume and allegiance. Canvas compositing keeps
// the original folds, hair and face, including on file:// with no pixel reads.
const uniformTiles=new Map();
function dressFigure(g,p,host,side){
  const costume=host==='魔'?'魔修':mapArt.costume(p);
  const cutout=p.riftSkin!=null?p.riftSkin:p.hellhound?5:p.wingbat?16:host==='妖'?3:host==='魔'?13:host==='冥'?12:
    host==='巫'?p.legion&&!p.captain?14:4:host==='人'&&p.captain?15:null;
  const size=p.riftSkin!=null||p.hellhound||p.wingbat||p.captain?18:16;
  let fallback=false;
  function paint(ctx){
    if(cutout!=null){
      ctx.imageSmoothingEnabled=true;
      if(terrainArt.sprite(ctx,cutout,0,p.wingbat||cutout===16?-2:0,size))return true;
      fallback=true
    }
    if(costume){
      if(mapArt.draw(ctx,costume,0,0,14))return true;
      fallback=true
    }
    if(!figures.complete||!figures.naturalWidth)return false;
    drawOutfit(ctx,outfit(p),0,0,16);return true
  }
  if(!side)return paint(g);
  const key=side.dye+'|'+(cutout!=null?'unit'+cutout+'-'+size:costume||outfit(p));
  let tile=uniformTiles.get(key);
  if(!tile){
    const src=tileCanvas(160,176),ink=src.getContext('2d');
    ink.setTransform(8,0,0,8,80,160);
    if(!paint(ink))return false;
    tile=tileCanvas(160,176);
    const c=tile.getContext('2d');
    c.drawImage(src,0,0);
    const dye=c.createLinearGradient(0,costume==='体修'&&cutout==null?96:82,0,117);
    dye.addColorStop(0,side.dye+'00');dye.addColorStop(1,side.dye);
    c.globalCompositeOperation='color';c.globalAlpha=.76;c.fillStyle=dye;c.fillRect(0,0,160,176);
    c.globalCompositeOperation='multiply';c.globalAlpha=.32;c.fillRect(0,0,160,176);
    c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.drawImage(src,0,0);
    ink.setTransform(1,0,0,1,0,0);
    ink.globalCompositeOperation='source-in';ink.fillStyle=side.rim;ink.fillRect(0,0,160,176);
    c.globalCompositeOperation='destination-over';c.globalAlpha=.85;
    for(const [dx,dy] of [[-3,0],[3,0],[0,3],[0,-3]])c.drawImage(src,dx,dy);
    if(!fallback)uniformTiles.set(key,tile)
  }
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
  g.drawImage(tile,-10,-20,20,22);return true
}
function figure(g,p,x,y,c,t,moving=false,stroke=0,compact=false,side=null){
  const b=pen(g),f=p.left?-1:1;
  oval(g,x,y,4,1,'#25353566');
  if(p.beast&&!p.riftOrigin){hillMap.beast(g,p,b,x,y,t,moving);return}
  const lift=flightHeight(p,t),walk=moving&&!lift,phase=t*11+p.uid,host=p.legion||p.race;
  if(lift)y-=lift;
  if(lift&&!side&&host!=='冥'&&host!=='魔'){
    g.save();g.translate(x,y);g.scale(f,1);
    if(compact){
      g.fillStyle=p.rank===20?'#ffdf8ec9':p.rank>=10?'#dec9ffd1':'#8cdfe8c9';
      g.beginPath();g.moveTo(-4,0);g.lineTo(5,0);g.lineTo(3,.6);g.lineTo(-4,.6);g.fill()
    }else{
      g.fillStyle=host==='巫'?'#ffdc74':'#67e9ff';
      g.beginPath();g.moveTo(-5,0);g.lineTo(9,0);
      g.lineTo(5,1.6);g.lineTo(-5,1.6);g.fill();
      g.fillStyle='#faffea';g.fillRect(-5,0,12,.75);
      b(-8,0,3,1,'#813c32');b(-5,-1,1,4,'#ffc453');b(-9,0,1,1,'#ffe590');
    }
    g.restore()
  }
  if(p.rank>=10&&!compact){
    const aura=p.rank===20?'#fff09d':p.rank>=16?'#ffd194':'#e1caff';
    g.save();g.strokeStyle=aura;g.lineWidth=.55;
    g.beginPath();g.arc(x+.5,y-9,7,0,Math.PI*2);g.stroke();
    if(p.rank===20){
      g.fillStyle='#ffce61';g.beginPath();
      g.moveTo(x-3,y-18);g.lineTo(x-1,y-17);g.lineTo(x,y-19);
      g.lineTo(x+1,y-17);g.lineTo(x+3,y-18);g.lineTo(x+2,y-15.5);
      g.lineTo(x-2,y-15.5);g.fill();
      g.fillStyle='#a94126';g.fillRect(x-.5,y-17,1,1)
    }
    g.restore()
  }
  const step=walk?Math.sin(phase):0;
  const lean=stroke*.11+(walk?.045+step*.045:moving?.065:0);
  g.save();
  g.translate(x,y-Math.abs(step)*.8);
  if(compact)g.scale(.85,.85);
  g.scale(f,1);g.rotate(lean);
  if(!moving)g.scale(1,1+.012*Math.sin(t*3+p.uid));
  if(!dressFigure(g,p,host,side))fallbackFigure(b,p,c);
  figureTrim(g,p,c);
  g.restore();
  if(p.home&&p.age>=12)villagerGear(b,p,x,y);
  if(p.blessed&&!compact){b(x-2,y-18,5,1,'#fff480');b(x,y-20,1,5,'#fff480')}
  if(!side&&!p.race&&!p.legion&&p.hp<95){
    if(!compact){b(x-5,y-16,10,1,'#512127');b(x-5,y-16,p.hp/10,1,'#ff7165')}
    else if(p.hp<=45){b(x-4,y+1,8,1,'#512127');b(x-4,y+1,Math.max(1,p.hp*.08),1,'#ff7165')}
  }
}
function fallbackFigure(b,p,c){
  b(-2,-3,2,3,'#252a36');b(1,-3,2,3,'#252a36');
  b(-3,-7,7,5,'#293643');b(-2,-6,5,4,c);b(1,-6,1,4,'#fff7d2');
  b(-3,-11,7,5,'#322833');b(-2,-10,5,4,'#ffda99');
  b(-3,-12,7,3,'#25283a');b(-4,-10,3,4,'#262435');b(-1,-14,3,3,'#2a2b39');b(-2,-12,5,1,p.rank>=2?'#ffdf67':c);
  b(1,-9,1,2,'#342531');b(-1,-9,1,2,'#342531');
  b(2,-7,1,1,'#e88a64');b(-2,-4,5,1,'#73513d');
  if(p.home&&p.age>=12){
    b(-5,-12,11,1,'#75442d');b(-4,-13,9,1,'#e9ad48');b(-2,-14,5,1,'#ffe092')
  }
}
// Map objects and the corresponding tools use the same atlas and silhouettes.
const emblems=document.getElementById('emblems');
document.documentElement.style.setProperty('--emblems','url("'+emblems.src+'")');
function mapEmblem(g,id,x,y,w,h){
  if(!emblems.complete||!emblems.naturalWidth)return false;
  const s=emblems.naturalWidth/4;
  g.save();g.imageSmoothingEnabled=true;
  g.drawImage(emblems,(id%4)*s,Math.floor(id/4)*s,s,s,x-w/2,y-h/2,w,h);
  g.restore();return true
}
function portal(g,a,t){
  const b=pen(g),x=Math.round(a.x*U),y=Math.round(a.y*U);
  const c={rift:'#ffe073',cave:'#9de7cf',legacy:'#e4b9ff',immortal:'#fff1b0'}[a.kind];
  const open=a.kind!=='cave';
  oval(g,x,y,11,4,'#15374880');
  if(a.kind==='rift'){
    if(!mapEmblem(g,9,x,y-10,20,24)){
      oval(g,x,y-9,7,10,'#3e375a');oval(g,x,y-9,6,9,c);
      oval(g,x,y-9,5,8,'#a46864');oval(g,x,y-9,4,7,'#592f60')
    }
    const h=y-10+Math.round(Math.sin(t*3+a.id)*2);
    b(x-2,h,5,1,c);b(x,h-3,1,7,'#fffad1')
  }else if(!mapArt.draw(g,a.kind,x,y+2,23)){
    for(let j=0;j<14;j++){
      const r=10-Math.floor(j*.53);
      b(x-r,y-j,r*2+1,1,'#2e454b');b(x-r+1,y-j,r,1,'#688481');
      if(j>10)b(x-r,y-j,r+3,1,c)
    }
    oval(g,x,y-4,4,6,'#162e3c');b(x-4,y-4,9,5,'#162e3c');
    if(open){oval(g,x,y-4,3,4,c);b(x-3,y-4,7,4,c)}
    else{b(x-3,y-7,7,6,'#78473f');b(x,y-8,1,8,c)}
  }
  b(x-7,y,15,2,'#48555c');b(x-6,y,13,1,c);
  if(open)for(let i=0;i<6;i++)b(x+Math.sin(i*7+t)*9,y-(i*11+t*9)%24,1,2,c)
  if(a.relic){
    const h=y-27+Math.round(Math.sin(t*3+a.id)*1.6);
    if(mapArt.draw(g,'宝箱',x,h+9,12))return;
    b(x-5,h+1,11,7,'#472432');b(x-4,h,9,9,'#472432');
    b(x-4,h+2,9,5,'#b35742');b(x-3,h+1,7,2,'#ffbd5a');
    b(x-4,h+4,9,1,'#ffdb85');b(x-1,h+3,3,3,'#ffce67');b(x,h+3,1,2,'#ffffdc')
  }
}
function crystal(g,v,c,t){
  let b=pen(g),x=Math.round(v.x*U),y=Math.round(v.y*U);
  oval(g,x,y,11,5,'#20546699');oval(g,x,y,10,4,c);oval(g,x,y,8,3,'#265965');
  y-=8+Math.round(Math.sin(t*2+v.x)*2);
  if(!mapEmblem(g,3,x,y,19,20))for(let j=-7;j<=6;j++){
    let a=Math.floor((7-Math.abs(j))*.67);
    b(x-a-1,y+j,2*a+3,1,'#205466');b(x-a,y+j,2*a+1,1,c);b(x-a,y+j,a,1,'#bdfff8');b(x,y+j,1,1,'#ffffff')
  }
  for(let i=0;i<5;i++)b(x+Math.sin(i*23)*9,y+7-(t*7+i*6)%21,1,2,'#e0fff4')
  for(let i=0;i<Math.ceil(v.herbs/4);i++){
    const xx=x-10+i*3;b(xx,y+7,1,4,'#315946');b(xx-1,y+6,3,2,'#cdf675');b(xx,y+5,1,2,'#fff3be')
  }
}

;
'use strict';
// Small original pixel silhouettes. The directory and the live map use the very same sprites.
const spiritArt=(()=>{
  const colors={
    '#':'#142832',a:'#f9edcf',r:'#db5038',o:'#f88a3d',h:'#ffbe5e',w:'#fffde4',c:'#88efec',
    v:'#315552',d:'#315931',g:'#5c9c37',l:'#bfde4f',n:'#725038',b:'#af7744',t:'#e1ab68',
    f:'#405270',s:'#76859c',u:'#b6c6d0',i:'#339bac',p:'#fab599',y:'#ffdc72',x:'#b33b30'
  };
  const designs={
    fox:[
      '.......##....##',
      '.......#o#..#o#',
      '.###...#ar##ao#',
      '#wwa#..#hhoooo#',
      '#aao#.#o#ho#ho#',
      '.#oor##waaaawaa#',
      '..#ro#rhwaw#ww#',
      '..#rorooaawaw#',
      '...#rohooaaw#',
      '...#xa#ro#rr#',
      '....#a#.##.##',
      '....###'
    ],
    pine:[
      '.......#',
      '......#l#',
      '.....#glg#',
      '....#lgdgg#',
      '...#llggdgd#',
      '...##ddggd##',
      '..#gllgllggd#',
      '.#lldgggddggg#',
      '#gggd#ttb#ddgd#',
      '.###nbtbtbn###',
      '....#n#bt#n#',
      '....#btaytb#',
      '...#gbnnnnbg#',
      '..#n#nb#nbn#n#',
      '..###n###n###'
    ],
    carp:[
      '..##.....##',
      '.#aw#..##or##',
      '.#oow##waarrw##',
      '..#roorraawarwo#',
      '...#xwowwwr#yao#',
      '..#oowroowwawww#',
      '.#wa#xrwawwwoo#',
      '.#a#.#wwa###r#',
      '..#...##.##.#'
    ],
    stone:[
      '.......###',
      '....###guu##',
      '...#llluusss#',
      '..#guuussfsf#',
      '..#ussfs#y#fs#',
      '.##s#y#f###ff##',
      '#usff##scsfsfss#',
      '#ss#fsscsff#fus#',
      '#ff#sfcwcsf#fss#',
      '.###ffscfff####',
      '...#usf##usf#',
      '...#ssf##ssf#',
      '...####.####'
    ],
    blade:[
      '..........##',
      '.........#w#',
      '........#wc#',
      '...#...#wci#',
      '..#y#.#wci#',
      '...#y#wci#',
      '....#yci#',
      '...#cyy#',
      '..#f#.#y#',
      '.#b#...#',
      '#y#rr#',
      '.#.#ro#',
      '....#r#'
    ]
  };
  const icons={};
  for(const [key,rows] of Object.entries(designs)){
    const sprite=icons[key]=tileCanvas(18,18),b=pen(sprite.getContext('2d'));
    rows.forEach((line,y)=>[...line].forEach((v,x)=>{
      if(colors[v])b(x+1,y+17-rows.length,1,1,colors[v])
    }))
  }
  function icon(code){
    const el=tileCanvas(22,22);el.className='spiritIcon';el.setAttribute('aria-hidden','true');
    el.getContext('2d').drawImage(icons[code],2,Math.floor((designs[code].length-12)/2));return el
  }
  function star(b,x,y,c){b(x,y-1,1,3,c);b(x-1,y,3,1,c);b(x,y,1,1,'#fffded')}
  function draw(p,point,t,lit){
    const x=Math.round(point.x*U),y=Math.round(point.y*U),key=p.species;
    const tint=spiritKinds[key].color,beat=t*3+p.uid,bob=Math.sin(beat),fish=key==='carp';
    const moving=p.goal&&dist(p,p.goal)>.6;
    g.save();g.translate(x,y);g.scale(p.left?-1:1,1);g.imageSmoothingEnabled=false;
    const b=pen(g);
    if(lit||p.shaping){oval(g,0,0,11,4,'#ffe294');oval(g,0,0,9,3,'#30635e')}
    else oval(g,0,0,7,2,fish?'#173c66a6':'#1e343688');
    if(fish){
      b(-10,0,6,1,'#a3eef4');b(-6,2,5,1,'#87ccde');b(4,1,6,1,'#c0ffff');
      b(-8-Math.round(bob*3),-5,3,1,'#b6ffff')
    }
    if(key==='blade'||p.shaping)g.translate(0,-3+Math.round(bob*2));
    else if(moving)g.translate(0,-Math.round(Math.abs(Math.sin(beat*3))*1.4));
    g.drawImage(icons[key],-9,-17+(fish?2:0));
    if(key==='fox'&&p.cargo){
      b(6,-6,4,2,'#6c332d');b(7,-5,2,3,'#ffde94');b(6,-7,4,2,'#ff6556');b(7,-7,2,1,'#fff6cb')
    }
    if(key==='stone'&&p.cargo){b(-9,-8,5,6,'#213948');b(-8,-7,3,3,'#cab687');b(-8,-7,2,1,'#fff0ce')}
    if(key==='pine'){b(-5+Math.round(bob),-9,2,1,'#e5f487');b(2,-11,1,1,'#f7e990')}
    for(let i=0;i<=p.rank;i++){
      const phase=beat*.72+i*2.1;
      const u=Math.cos(phase)*10,v=-8+Math.sin(phase)*6;
      if(!i||lit)star(b,u,v,tint);else b(u,v,1,1,tint)
    }
    if(p.shaping){
      const pulse=p.shaping%9;
      for(let i=0;i<3;i++)oval(g,-8+i*8,-28+(i%2?-2:0),7,3,'#344658');
      b(-7,-31,8,1,'#768291');b(3,-29,5,1,'#b6a5b4');
      if(pulse<4){
        const side=p.shaping%2?1:-1;
        for(let n=0;n<15;n++){
          const dx=Math.round((n<7?-n*.65:8-n*.6)*side);
          b(dx-1,n-26,4,1,'#97d9ff');b(dx,n-26,2,1,'#fffdeb')
        }
      }
    }
    if(p.lastGift&&w.time-p.lastGift<14){
      for(let i=0;i<5;i++){
        const u=-8+4*i,v=(i*.23+t)%1;
        if(fish)b(u,-22+v*14,1,3,'#b4fbff');
        else star(b,u,-9-v*11,tint)
      }
    }
    g.restore()
  }
  function mark(p,x,y,t){
    if(!p.species||scale<3.3)return;
    const b=pen(g),tint=spiritKinds[p.species].color;
    const side=p.left?1:-1,head=y-flightHeight(p,t)-13;
    b(x+side*4-1,head-1,3,3,'#16343e');star(b,x+side*4,head,tint)
  }
  return {draw,mark,icon}
})();

;
'use strict';
function cottage(g,x,y,tall){
  const b=pen(g),h=tall?10:6;
  oval(g,x+1,y,9,2,'#324c4560');
  b(x-6,y-h,13,h,'#714631');b(x-5,y-h,11,h-1,'#ffdc9d');
  b(x-4,y-h,1,h,'#92502d');b(x+4,y-h,1,h,'#92502d');
  b(x-1,y-5,3,5,'#52362c');b(x,y-4,1,4,'#ad6a38');
  const roof=tall?['#254f53','#377875','#73aaa0','#a8ded3']:['#71402b','#b86333','#e49b3f','#ffda75'];
  for(let j=0;j<5;j++){
    const r=8-j;
    b(x-r,y-h-j,2*r+1,1,roof[j===0?0:j<3?1:2]);
    b(x-r,y-h-j,r+2,1,roof[j===0?0:j<3?2:3])
  }
  b(x-4,y-h-5,9,1,roof[0]);b(x-3,y-h-5,6,1,roof[2]);
  if(tall){
    b(x-5,y-7,11,2,'#683e2e');b(x-3,y-9,7,2,'#ffb84c');
    b(x-7,y-6,2,4,'#bd3c28');b(x+6,y-6,2,4,'#bd3c28')
  }
}
function hamlet(g,v,decor){
  const b=pen(g),x=Math.floor(v.x*U),y=Math.floor(v.y*U);
  for(let i=-23;i<=23;i++){
    const j=Math.round(Math.sin(i*.14)*2);
    b(x+i,y+j,1,5,'#b9965e');b(x+i,y+j,1,4,i%7?'#e9ca85':'#e1b775')
  }
  for(let j=-11;j<15;j++)b(x+Math.round(Math.sin(j*.2)),y+j,4,1,'#e9ca85');
  for(const [i,j,n] of [[-15,-4,0],[3,-5,0],[17,13,1],[1,16,2]]){
    if(n<=v.level)decor.push([x+i,y+j,'hut',n===2])
  }
  if(v.craft!=='休市')decor.push([x+16,y+1,'stall',v.craft]);
  const tx=Math.floor(v.grove.x*U),ty=Math.floor(v.grove.y*U);
  for(const [i,j] of [[0,0],[5,5],[-5,6]])decor.push([tx+i,ty+j,'tree',false,true]);
  const fx=Math.floor(v.farm.x*U),fy=Math.floor(v.farm.y*U);
  if(!mapArt.draw(g,'田地',fx,fy+7,23)){
    b(fx-9,fy-6,20,14,'#8a5c36');b(fx-8,fy-5,18,12,'#be883b');
    for(let j=-5;j<7;j+=3)for(let i=-8;i<10;i+=3){
      b(fx+i,fy+j,2,2,'#efb537');b(fx+i,fy+j,1,1,'#fff293')
    }
    b(fx-9,fy+7,20,1,'#f2e4a3');b(fx-9,fy-6,1,13,'#6fb5af');
  }
  if(v.shore){
    const sx=Math.floor(v.shore.x*U),sy=Math.floor(v.shore.y*U);
    for(let j=-3;j<=3;j+=2){b(sx-4,sy+j,9,2,'#845133');b(sx-4,sy+j,8,1,'#edbb70')}
    for(let i of [-4,4])b(sx+i,sy-6,1,9,'#674428')
  }
}
function marketStall(g,x,y,craft){
  const b=pen(g),rice=craft==='米糕',cloth=rice?'#cc5541':'#248e88';
  oval(g,x,y,7,2,'#36453166');
  if(mapArt.draw(g,craft,x,y+1,15))return;
  b(x-5,y-8,11,8,'#693e29');b(x-4,y-7,9,4,'#392f33');
  b(x-5,y-3,11,2,'#c47d43');b(x-5,y-3,10,1,'#f2c579');
  for(let i=-2;i<=2;i++){
    b(x+i*2-1,y-10,2,4,i%2?'#fff3bc':cloth);
    b(x+i*2-1,y-6,2,1,i%2?'#dbb268':'#713c35')
  }
  b(x-6,y-10,12,1,'#744631');
  for(let i=-3;i<=3;i+=3)b(x+i-1,y-5,2,2,rice?'#ffefc5':'#dd9d54')
}
function tributePath(w,v,fields){
  const s=w.sect(v.patron);
  if(!s||s.ruin)return [];
  let at=index(v.x,v.y);
  const field=w.field(s,at,fields,1),paved=w.roads?.length?w.pavedRoads():null,path=[];
  // Trace the same land-only distance field as the carrier.
  for(let i=0;field[at]>1&&i<300;i++){
    path.push(at);
    const next=w.nextLandCell(at,field,paved);
    if(next===at)break;
    at=next
  }
  return path
}
function villagerGear(b,p,x,y){
  if(p.duty?.market){
    const side=p.left?5:-9;
    b(x+side,y-15,1,11,'#593525');b(x+side,y-16,5,4,'#245461');
    b(x+side+1,y-15,3,2,'#ffcf61');
    if(!p.duty.pickup){
      b(x+side-1,y-9,6,7,'#734630');b(x+side,y-8,4,5,'#e9a444');
      b(x+side+1,y-8,1,5,'#ffe590');b(x+side,y-6,4,1,'#fff0ae')
    }
  }else if(p.duty?.food||p.duty?.wood){
    const side=p.left?4:-9;
    b(x+side,y-9,5,7,'#74452f');b(x+side+1,y-8,3,5,p.duty.to?'#f17146':p.duty.wood?'#d4964d':'#f2dc67');
    b(x+side,y-6,5,1,'#ffe2a1')
  }
}
function shieldRing(g,s,t){
  const x=Math.round(s.x*U),y=Math.round(s.y*U);
  g.save();g.strokeStyle=s.color;g.globalAlpha=.72;g.lineWidth=1;
  g.beginPath();g.ellipse(x,y,43,24,0,0,Math.PI*2);g.stroke();
  const b=pen(g);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+t*.4;b(x+Math.cos(a)*43-1,y+Math.sin(a)*24-1,3,3,'#fff6ad')
  }
  g.restore()
}

;
'use strict';
const affiliation=p=>p.job?.captive?w.sect(p.job.from).name+'战俘':w.village(p.home)?.name||w.sect(p.team)?.name||
  (p.visit?.from?p.visit.from+'界 · '+p.visit.home:p.legion?p.originPlane+'界 · '+w.tribeOf(p).name:p.race?w.tribeOf(p).name+' · '+w.tribeOf(p).title:'散修');
function locationCard(v){
  const list=w.villagers(v),n=list.length,carrier=list.find(p=>p.duty?.to);
  const shipping=carrier?carrier.name+' · '+carrier.action:'';
  return '<div class="ruralStatus"><div class="row"><b>'+(n?'民居 '+(v.level+1)+' 级':'空村')+
    '</b><span>'+n+' / '+w.villageCapacity(v)+' 人</span></div>'+
    (v.alarm?'<p class="intent">警锣响起 · '+(w.alarmBeast(v)?.name||'山兽')+'靠近村仓</p>':'')+
    (v.rainCrop?'<small>甘霖润田 · 收割后还可增收 '+v.rainCrop+' 粮</small>':'')+
    (v.special?'<small>特产 '+v.special+' × '+v.stock+'　'+(v.portReady?'渡口已开':'尚未开渡')+'</small>':'')+
    '<div class="stock"><div>粮食<b>'+v.food+'</b><small>上年收获 '+v.lastFood+'</small></div>'+
    '<div>木材<b>'+v.timber+'</b><small>上年采伐 '+v.lastWood+'</small></div>'+
    '<div>林木<b>'+v.trees+'</b><small>每年生长 4</small></div></div>'+
    '<div class="row"><span>'+(w.sect(v.patron)?.name||'自主村落')+' · '+v.policy+'</span><small>'+
    (v.shortage?'缺粮 '+v.shortage+' 年':shipping||'已交贡 '+v.deliveries+' 次')+'</small></div></div>'
}
function goVillage(v){
  select(0);center(v);scale=Math.max(8,scale);inspect(v);
  if(width>620)cx+=Math.min(165,width*.19)/scale;
  else cy+=height*.16/scale
}
function villageBook(){
  show('villages','人间村落');
  info('<div class="era"><small>灵历 '+w.year+' 年 · '+w.villages.length+' 处聚落</small><h3>村民 '+
    w.people.filter(p=>p.home).length+' 人　入门 '+(w.records['村中收徒']||0)+' 人</h3>'+
    '<p>用「凡人」点开阔陆地，五人可择地建村。在村中点「村务」可改奉宗门，或暂停纳贡。</p></div>');
  const merchants=w.people.filter(p=>p.duty?.market);
  btn('乡集 · '+merchants.length+' 名行商在途',()=>marketBook(),'primary').id='markets';
  btn('放置凡人',()=>select(1));
  for(const v of w.villages){
    const n=w.villagers(v).length;
    btn('<span class="dot ricedot">◆</span>'+v.name+'<small>'+(n?n+' 人 · '+(w.sect(v.patron)?.name||'自主')+' · 粮 '+v.food:'空村')+'</small>',()=>goVillage(v),'row')
  }
  btn('返回山海志',journal)
}
function presets(options,active,change){
  const group=document.createElement('div');group.className='presets policy';
  body.append(group);
  for(const name of options){
    const b=btn(name,()=>change(name),active===name?'primary':'');
    b.setAttribute('aria-pressed',active===name);group.append(b)
  }
}
function trackResident(p){
  select(0);center(p);scale=Math.max(scale,8);inspect(p);following=followAccess.enabled;details()
}
function marketBook(){
  show('markets','乡集与商路');
  const merchants=w.people.filter(p=>p.duty?.market);
  info('<div class="era"><small>灵历 '+w.year+' 年 · '+merchants.length+' 名行商在途</small><h3>开市 '+(w.records['集市开张']||0)+' 次　启蒙 '+(w.records['村塾启蒙']||0)+' 人</h3>'+
    '<p>米糕村与木器村互换特产。两地各自收货后开集，市钱可供孩子读书，也能随贡队送往山门。</p></div>');
  for(const p of merchants){
    const v=w.village(p.home),t=w.village(p.duty.market);
    btn('追踪'+p.name+'<small>'+v.name+' · '+t.name+'<br>'+p.action+'</small>',()=>trackResident(p),'row primary')
  }
  info('<h3>各村作坊</h3>');
  for(const v of w.villages){
    const n=w.villagers(v).length;
    const busy=merchants.some(p=>p.home===v.id||p.duty.market===v.id);
    btn(v.name+' · '+v.craft+'<small>'+(busy?'通商中':marketStatus(v,n))+'<br>市钱 '+v.coins+' 串</small>',()=>marketPage(v),'row')
  }
  if(!w.villages.length)info('<p>放下五名凡人，在开阔陆地建村。</p>');
  btn('返回人间村落',villageBook)
}
function marketStatus(v,n){
  const block=w.marketBlock(v,n);
  if(block)return block;
  if(v.nextTrip>w.year)return '备货还需 '+(v.nextTrip-w.year)+' 年';
  const neighbors=w.villages.filter(t=>v!==t&&dist(v,t)<=96&&w.reachable(v,t));
  if(!neighbors.length)return '附近无陆路邻村';
  const partners=neighbors.filter(t=>t.craft!=='休市'&&t.craft!==v.craft);
  if(!partners.length)return '缺少互补特产';
  if(!partners.some(t=>w.tradeAllowed(v,t)))return '战时停商';
  return '等待配对'
}
function marketPage(v){
  show('market',v.name+' · 乡集');
  const list=w.villagers(v);
  const trader=w.people.find(p=>p.duty?.market&&(p.home===v.id||p.duty.market===v.id));
  const other=trader&&w.village(trader.home===v.id?trader.duty.market:trader.home);
  info('<div class="era"><small>粮 '+v.food+'　木 '+v.timber+'　开市 '+v.fairs+' 次</small><h3>市钱 '+v.coins+' 串　村塾启蒙 '+v.students+' 人</h3>'+
    '<p>'+(trader?other.name+'商路 · '+trader.action:marketStatus(v,list.length))+'</p></div>');
  if(trader)btn('追踪行商 · '+trader.name,()=>trackResident(trader),'primary');
  info('<h3>作坊出货</h3>');
  presets(['米糕','木器','休市'],v.craft,name=>{w.setCraft(v,name);marketPage(v)});
  info('<p>米糕每批用 16 粮，木器用 8 木。村里至少五人，备货后须留两年口粮和五木。改产或休市会撤回尚未交换的货物。</p>');
  info('<h3>邻村商情</h3>');
  const neighbors=w.villages.filter(t=>t!==v&&dist(v,t)<=96&&w.reachable(v,t)).sort((a,b)=>dist(a,v)-dist(b,v));
  if(!neighbors.length)info('<p>周围 96 格没有陆路可达的村落。</p>');
  for(const t of neighbors){
    const reason=other===t?(trader.duty.returning?'返程中':'通商中'):
      v.craft==='休市'?'本村休市':w.relation(v.patron,t.patron)==='交战'?'两宗交战':
      v.craft===t.craft?'特产相同':w.people.some(p=>p.duty?.market&&(p.home===t.id||p.duty.market===t.id))?'另有商路':marketStatus(t,w.villagers(t).length);
    btn(t.name+' · '+t.craft+'<small>'+Math.ceil(dist(v,t))+' 格 · '+reason+'</small>',()=>marketPage(t),'row')
  }
  info('<h3>市钱怎么花</h3><p>异地货物到村后开集，每次得 9 串。村塾每四年可花 3 串，让一名 5 至 15 岁的孩子资质提高 0.15，最高 2.2。每人只启蒙一次。</p>'+
    '<p>村中留 3 串，余钱每次最多随贡队送出 3 串。宗门可用来开灵宴或资助丹房。</p>');
  btn('返回村务',()=>villageCouncil(v));btn('所有商路',marketBook);
  info('<h3>村中纪事</h3>');timeline(v.news)
}
function villageCouncil(v){
  show('council',v.name+' · 村务');
  info(locationCard(v));
  const list=w.villagers(v),s=w.sect(v.patron);
  const patients=list.filter(p=>w.injured(p)),medic=w.people.find(p=>p.job?.clinic===v.id);
  if(patients.length){
    info('<h3>战后休养 · '+patients.length+' 人负伤</h3><small>伤员恢复缓慢。村中特产和运来的灵芝都能入药。</small>');
    if(medic)followCourt(medic,'医者',medic.action);
    for(const q of patients)btn(q.name+'<small>'+q.action+' · 气血 '+Math.ceil(q.hp)+' ›</small>',()=>trackResident(q),'row')
  }
  const adult=list.filter(p=>p.age>=12);
  info('<small>每人每年消耗一份粮。'+(v.level<2?'下次扩建需 '+(6+v.level*4)+' 人、'+(10+v.level*6)+' 木及一年的口粮外加 5 粮。':'民居已达最高级。')+'</small>');
  const carrier=list.find(p=>p.duty?.to);
  if(carrier)btn('追踪运贡人 · '+carrier.name,()=>trackResident(carrier),'primary');
  const settler=list.find(p=>p.duty?.migrate);
  if(settler)btn('追踪拓村队 · '+settler.name,()=>trackResident(settler),'primary');
  btn('乡集与村塾<small>'+v.craft+' · 市钱 '+v.coins+' 串</small>',()=>marketPage(v),'row');
  info('<h3>粮木分配</h3><div class="presets" id="tribute"></div>');
  const policies={'休养':'停止派出贡队和招收弟子。已出发的贡队照常交货。',
    '均衡':'留足两年口粮，至少间隔四年运贡一次，上限 12 粮、8 木。人丁兴旺时会外出拓村。',
    '厚贡':'暂停拓村，保留一年口粮，至少间隔两年运贡一次，上限 18 粮、8 木。'};
  for(const name of Object.keys(policies)){
    const b=btn(name,()=>{v.policy=name;villageCouncil(v)},v.policy===name?'primary':'');
    $('#tribute').append(b)
  }
  info('<small>'+policies[v.policy]+'</small>');
  if(list.length){
    btn('庇护宗门 · '+(s?.name||(v.independent?'自主':'自动择宗')),()=>choosePatron(v));
    if(s)btn('查看'+s.name+'的建设',()=>estatePage(s))
  }
  info('<h3>村中生计</h3><small>'+Object.entries(occupations).map(([key,name])=>name+' '+adult.filter(p=>!p.duty?.to&&!p.duty?.migrate&&!p.duty?.market&&(p.duty?.work||p.trade)===key).length).join('　')+
    '　行商 '+adult.filter(p=>p.duty?.market).length+
    '　孩童 '+(list.length-adult.length)+'</small>');
  if(!v.shore)info('<small>附近没有可达的浅滩，村民靠耕作获取口粮。</small>');
  btn('在地图查看',()=>goVillage(v));
  btn('查看所有村落',villageBook);
  info('<h3>村中纪事</h3>');timeline(v.news);
  info('<h3>村籍 · '+list.length+' 人</h3>');
  for(const p of list)personRow(p,p.age+'岁 · '+p.action)
}
function choosePatron(v){
  show('patron',v.name+' · 择宗');
  info('<p>妖兽靠近时，宗门会派空闲修士护村，也可在村中收徒，接收粮木。只列出 64 格内陆路可达且尚有名额的宗门，每宗最多两村。改奉后，在途贡品会退回村里。</p>');
  for(const s of w.patronChoices(v)){
    const b=btn(s.name+' · 相距 '+Math.ceil(dist(v,s))+' 格',()=>{w.setPatron(v,s.id);villageCouncil(v)},v.patron===s.id?'primary':'');
    b.disabled=v.patron===s.id
  }
  btn('保持自主 · 不再自动归附',()=>{w.setPatron(v,0);villageCouncil(v)});
  btn('恢复自动择宗',()=>{w.setPatron(v,w.patronChoices(v)[0]?.id||0,false);villageCouncil(v)});
  btn('返回村务',()=>villageCouncil(v))
}
function estatePage(s){
  show('estate',s.name+' · 山门建设');
  if(s.ruin){info('<p>山门已破，宗库已散。</p>');return btn('返回山海志',journal)}
  info('<div class="era"><small>收贡 '+s.deliveries+' 次 · '+(s.grandFeast?'本年灵宴，修炼加快 12%':s.feast?'本年开宴，修炼加快 6%':'本年未开宴')+
    '</small><h3>粮 '+s.food+'　木 '+s.timber+'　市钱 '+s.coins+' 串</h3></div>');
  info('<h3>宗库用度 · 次年生效</h3>');
  presets(['开宴','丹房','积存'],s.budget,name=>{s.budget=name;estatePage(s)});
  info('<p>'+({开宴:'每年花 3 粮开宴，修炼加快 6%。再有 3 串市钱和 12 木，可办灵宴，提升至 12%。',
    丹房:'停宴。每次成丹时花 3 串市钱和 12 木，额外炼成两枚。已增产 '+s.extraPills+' 枚。',
    积存:'暂停开宴与丹房资助。照常收徒、建设和炼丹。'})[s.budget]+'</p>');
  info('<small>每年最多建一座。宗库会先留出下项工程的粮木。市钱由附庸村落随贡队送来。</small>');
  for(const [i,b] of estateProjects.entries()){
    info('<div class="project"><div class="row"><span>'+b.name+'</span><b>'+(s.stage>i?'已建成':s.stage===i?'待建 · '+b.food+' 粮 '+b.wood+' 木':'待解锁')+
      '</b></div><small>'+b.benefit+'</small></div>')
  }
  const villages=w.villages.filter(v=>v.patron===s.id);
  info('<h3>附庸村落 · '+villages.length+' / 2</h3><small>村中至少十人且成年劳力足够，宗门可耗两粮择优收徒。</small>');
  for(const v of villages)btn(v.name+'<small>'+w.villagers(v).length+' 人 · '+v.policy+' · 交贡 '+v.deliveries+' 次</small>',()=>villageCouncil(v),'row');
  btn('人间村落',villageBook);btn('返回宗门',()=>inspect(s))
}
function villageLabels(placeLabel){
  if(scale<3.4)return;
  g.font='bold 12px "Microsoft YaHei",sans-serif';
  for(const s of w.villages){
    const x=X(s.x),l=74,h=23;
    const y=placeLabel(x,Y(s.y)-Math.round((s.lineage?13:8)*scale)-12,l,h);
    if(x<0||x>width||y===null||y>height||plaques.some(q=>Math.abs(q.x-x)<(q.w+l)/2&&Math.abs(q.y-y)<27))continue;
    plaques.push({x,y,w:l,s});
    g.fillStyle='#3c3d2ade';g.strokeStyle=s.shortage?'#fa896a':'#edd18c';g.lineWidth=1;
    drawLabelBox(g,x-l/2,y-h/2,l,h,6);
    g.fillStyle=g.strokeStyle;g.fillText(s.name,x+7,y);
    if(s.realm){
      g.fillStyle=s.realm===s.id?'#ffdb84':'#d3d9be';g.fillRect(x-36,y-11,20,22);
      g.fillStyle='#412c26';g.fillText(w.nation(s)[0],x-26,y);continue
    }
    g.fillRect(x-27,y-1,9,6);g.beginPath();g.moveTo(x-29,y-1);g.lineTo(x-22,y-6);g.lineTo(x-16,y-1);g.fill()
  }
}

;
'use strict';
function tabs(active){
  const pages={'宗门':journal,'机缘':opportunities,'家族':lineages,'人物':legends,'灵宝':vault,'天地':heavens};
  info('<div class="pages"></div>');
  for(const [name,open] of Object.entries(pages)){
    const b=document.createElement('button');b.textContent=name;b.onclick=open;
    if(name===active)b.className='primary';
    $('.pages').appendChild(b)
  }
}
function itemName(p){
  const a=p.item;
  return a?w.relicName(a)+' · '+a.level+'品'+(a.iron?' · 玄铁增伤10%':'')+(a.sigil?' · 刻'+spells[a.sigil.kind].name:''):'尚无法宝'
}
function ties(s){
  if(s.ruin&&s.folk)return '故都失守，等待遗民重建';
  if(s.ruin)return s.conqueror?'被'+w.sect(s.conqueror).name+'吞并':'传承断绝';
  if(s.safeUntil>w.year)return (s.folk?s.kingdom===s.id?'立国':'属府':'复宗')+'休养至 '+s.safeUntil+' 年';
  const allies=[],enemies=[];
  for(const t of w.sects){
    if(w.relation(s.id,t.id)==='结盟')allies.push(t.name);
    if(w.relation(s.id,t.id)==='交战')enemies.push(t.name)
  }
  return '盟友 '+(allies.join('、')||'无')+(s.folk?'　敌国 ':'　敌宗 ')+(enemies.join('、')||'无')
}
function relations(s){
  show('ties',s.name+' · 盟约与征战');
  info('<p>'+s.side+'道　吞并 '+s.victories+(s.folk?' 次':' 宗')+'　飞升 '+s.glory+' 人</p><p>'+ties(s)+'</p>');
  btn('返回详情',()=>inspect(s));
  if(s.ruin)return;
  btn('查看战局和条款',()=>courtBook('战局',s));
  info('<h3>天道干预</h3><small>'+(w.kingdoms&&s.folk?'两国交战可点将攻城。属府举兵自立，将与原主国开战。':
    '交战前可点将，双方先锋先在途中交锋，胜方可继续攻山。进攻方须到达山门、压过守军并耗尽守山值，才能收编残部和灵脉。')+'</small>');
  for(const t of w.sects)if(t!==s&&!t.ruin){
    const state=w.relation(s.id,t.id),signed=w.treaty(s.id,t.id);
    info('<div class="row"><span>'+t.name+' · '+t.side+'道</span><b>'+state+(state==='中立'?'':'至 '+s.ties[t.id].until+' 年')+'</b></div>');
    const group=document.createElement('div');group.className='actions';body.append(group);
    const kind=w.clashKind(s,t);
    const province=w.kingdoms&&s.folk&&t.folk&&s.kingdom===t.kingdom&&(s.kingdom===s.id?t:t.kingdom===t.id?s:null);
    if(province)group.appendChild(btn('挑起叛乱',()=>clashView.begin(province),'danger'));
    if(state==='交战'&&kind)group.appendChild(btn('战场',()=>clashView.plan(s,t),'danger'));
    if(w.kingdoms&&!kind)continue;
    for(let type of ['结盟','交战','停战']){
      if(state===type||type==='交战'&&!kind)continue;
      let b=document.createElement('button');b.textContent=type;
      if(type==='交战'){
        b.className='danger';if(signed)b.textContent='毁约开战';
        if(t.safeUntil>w.year||s.safeUntil>w.year){b.disabled=true;b.textContent='休养中'}
      }
      b.onclick=()=>{
        if(type==='交战'){clashView.plan(s,t);return}
        w.decreePact(s,t,type,type==='停战'?6:16);
        if(w.clashes?.length)w.resolveClashes();
        tone(380);relations(s)
      };group.append(b)
    }
  }
}
function lineages(){
  show('clans','百家谱');tabs('家族');
  info('<p>同姓归为一族，按在世人数排列。后代有机会继承亲代的灵根、血脉和功法。</p>');
  btn('化神祖脉 · 查各姓传人',()=>soulView.lineIndex(),'primary').id='lineIndex';
  for(let [name,f] of Object.entries(w.families).sort((a,b)=>b[1].size-a[1].size||b[1].glory-a[1].glory)){
    btn('<span>'+name+'氏 · '+bloodlines[f.blood]+'</span><small>'+(f.size?f.size+' 人':'断嗣')+' / 鼎盛 '+f.peak+' · '+f.generation+' 代 · 飞升 '+f.glory+'</small>',()=>clan(name),'row')
  }
}
function timeline(list){
  if(list.length)info('<div class="timeline">'+list.map(e=>'<div><b>'+e.year+'年</b><span>'+e.msg+'</span></div>').join('')+'</div>')
}
function clan(name){
  let f=w.families[name];
  show('clan',name+'氏家谱');
  btn('返回百家谱',lineages);
  if(f.seat){
    const v=w.village(f.seat),chief=w.person(f.head);
    info('<div class="era"><small>祖祠 · '+v.name+'　族产 '+f.reserve+' / 40 份</small><p>缺粮时耗两份救荒。同族护法在场时，渡劫失败可耗四份保命。族产达到八份后，祭祖者可用三份族产和四木烧制青瓷。</p></div>');
    if(chief)personRow(chief,'族长');
    btn('前往'+name+'氏祖祠',()=>{goVillage(v);cx-=5;cy-=4})
  }
  info('<h3>始祖 '+f.founder+' · '+bloodlines[f.blood]+'血脉</h3><p>在世 '+f.size+' / 历代 '+f.born+'　鼎盛 '+f.peak+' 人　飞升 '+f.glory+' 人</p><small>祖脉特性 · '+bloodText[f.blood]+'</small>');
  let list=w.kin(name).sort((a,b)=>a.generation-b.generation||b.rank-a.rank);
  const mixed=list.filter(p=>p.lines?.length>1);
  if(mixed.length)info('<small>多脉后人 '+mixed.length+' 人，点姓名可查看各支占比。</small>');
  for(const p of list)personRow(p,'第'+p.generation+'代 · '+(p.parentName?'亲代 '+p.parentName:p.root+'灵根')+
    (p.lines?.length>1?' · '+bloodlines[p.blood]+p.lines[0].share+'%':''));
  info('<h3>族中大事</h3>');timeline(f.history)
}
function personRow(p,detail){
  btn((followAccess.enabled&&w.pinned===p.soul?'★ ':'')+p.name+'<small>'+ranks[p.rank]+' · '+detail+'</small>',()=>biography(p),'row')
}
function legends(){
  show('legends','修士录');tabs('人物');
  btn('天骄会 · 八人论道',tournament,'primary');
  if(w.kingdoms)btn('五族兴衰 · 神选与天骄',kingdomView.peoples).id='talentRegister';
  btn('魂修录 · 元神与血脉',()=>daoBook(3));
  const list=w.people.filter(p=>!p.beast).sort((a,b)=>b.rank-a.rank||b.wins-a.wins||b.xp-a.xp);
  let pinned=list.find(p=>p.soul===w.pinned);
  if(followAccess.enabled&&w.pinned){
    info('<h3>标记的神魂</h3>');
    if(pinned)personRow(pinned,pinned.previous?'前世 '+pinned.previous:'在世');
    else{
      const spirit=w.souls.find(s=>s.soul===w.pinned);
      info('<p>'+(spirit?spirit.name+'将于 '+spirit.year+' 年重入轮回':(w.pinName||'此人')+'已离开人世')+'</p>')
    }
  }
  info('<h3>轮回与夺舍</h3><small>历代转世 '+(w.records['转世']||0)+' 人 · 夺舍 '+(w.records['夺舍']||0)+' 人 · 待转世 '+w.souls.length+' 人</small>');
  for(const p of list.filter(q=>q.previous).slice(0,8))personRow(p,'前身 '+p.previous);
  info('<h3>在世修士与凡人 · '+list.length+' 人</h3>');
  for(let p of list)personRow(p,affiliation(p)+' · '+(p.home?p.action:p.wins+' 胜'))
}
function biography(p){
  show('life',p.name+' · '+ranks[p.rank]);
  info(courtInfo(p)+plotInfo(p));
  const live=w.people.includes(p),master=w.person(p.master),enemy=w.person(p.enemy);
  info('<p>'+p.clan+'氏第'+p.generation+'代　'+affiliation(p)+'　'+p.age+' 岁　'+p.root+'灵根</p>');
  info('<small>性情 · '+temperaments[p.nature][0]+'　'+temperaments[p.nature][1]+'</small>');
  if(p.schooled)info('<small>村塾启蒙 · 当前资质 '+p.gift.toFixed(2)+'</small>');
  if(p.home)btn('查看'+w.village(p.home).name+'村务',()=>villageCouncil(w.village(p.home)));
  if(live){
    info(intentText(p));
    if(!p.beast&&!p.home)btn('修真之路 · 破境与护道',()=>ascendView.person(p)).id='lifeRoad';
    btn('在地图追踪',()=>trackPerson(p),'primary assistTool');
    btn(w.pinned===p.soul?'取消神魂标记':'标记神魂 · 转世后可寻回',()=>assist.run('转世寻人',()=>{
      w.pinned=w.pinned===p.soul?0:p.soul;w.pinName=p.name;biography(p)
    }),'assistTool').id='pinSoul'
  }else{
    const next=w.people.find(q=>q.soul===p.soul);
    if(next)personRow(next,'今生')
  }
  if(w.kingdoms&&p.folk){
    const race=w.allegiance(p);
    info('<p class="folkTitle">'+p.folk+'族'+(p.possessed?'肉身 · '+race+'族神魂':'')+' · '+(w.sect(w.countryOf(p))?.name||'无所属国家')+' · 战功 '+(p.warMerit||0)+'</p>');
    if(w.lifeTags(p).length)info('<p>'+w.lifeTags(p).join(' · ')+'</p>');
    if(p.exileFrom)info('<p>'+(w.sect(p.exileFrom)?.oldName||w.sect(p.exileFrom)?.name||'故国')+'遗民</p>');
    if(p.lives?.length){
      info('<h3>神魂经历</h3>');
      for(const life of p.lives)info('<p class="folkEvent">'+(life.year?life.year+' 年 · ':'')+life.name+'　'+
        (life.folk?life.folk+'族 · ':'')+(life.country||'')+(life.chosen?' · 神选之子':'')+(life.talent?' · 天骄':'')+
        (life.rank!=null?' · '+ranks[life.rank]:'')+(life.enemy?' · 旧怨 '+life.enemy:'')+'</p>')
    }
    btn('查看'+race+'族',()=>kingdomView.folkPage(race))
  }
  if(p.previous)info('<p>'+(p.possessed?'夺舍者':'前身')+'　'+p.previous+'</p>');
  if(live&&!p.beast)soulView.entry(p);
  if(live&&!p.beast)forgeView.entry(p);
  info('<h3>血脉与师承</h3><p>'+bloodlines[p.blood]+' · '+bloodText[p.blood]+'</p>');
  if(p.ancestors.length)info('<small>'+p.ancestors.slice().reverse().concat(p.name).join(' → ')+'</small>');
  btn('查看'+p.clan+'氏家谱',()=>clan(p.clan));
  if(p.home)info('<p>'+w.nation(w.village(p.home))+(w.village(p.home).king===p.uid?' · 国主':'')+'　军功 '+(p.merit||0)+'</p>');
  if(p.martial||p.practice)info('<p>武道 · '+martialTitles[p.martial||0]+'　伤害 +'+16*(p.martial||0)+'%</p>');
  if(p.outcast)info('<p>叛出'+w.sect(p.outcast).name+'，转投魔道</p>');
  if(p.pet)info('<p>灵契 · '+p.pet.name+' '+p.pet.level+' 阶　伤害 +'+9*p.pet.level+'%'+(p.pet.kind==='守'?'，减伤 16%':'')+'</p>');
  const friend=p.friend&&w.person(p.friend);
  if(friend)personRow(friend,'挚友');
  if(p.enemy&&p.cause)info('<small>旧怨 · '+p.cause+'</small>');
  if(p.hometown&&w.village(p.hometown))btn('故乡 · '+w.village(p.hometown).name,()=>villageCouncil(w.village(p.hometown)));
  for(const [uid,name,role] of [[p.parent,p.parentName,'亲代'],[p.second,p.secondName,'亲代'],[p.mate,'','道侣']]){
    if(!uid)continue;
    const member=w.person(uid);
    if(member)personRow(member,role);
    else if(name)info('<small>'+role+' · '+name+'（已离开人界）</small>')
  }
  for(const child of w.people.filter(q=>q.parent===p.uid||q.second===p.uid))personRow(child,'子女');
  if(p.home&&p.study)info('<p>乡学 · '+schoolTitles[p.study]+(p.study===4?'　编志增收': '　研读 '+Math.min(p.lessons||0,p.study*3)+' / '+p.study*3+' 课，修满待试')+'</p>');
  if(master)personRow(master,'师父');else info('<p>师父　'+(p.masterName?p.masterName+'（已离世）':'未拜师')+'</p>');
  if(enemy&&!enemy.beast)personRow(enemy,'仇敌 · 对其伤害 +'+(p.nature===4?50:30)+'%');
  else if(p.enemyName)info('<p>仇敌　'+p.enemyName+(enemy?'':'（已离世）')+'</p>');
  for(const q of w.people.filter(q=>q.master===p.uid))personRow(q,'弟子');
  const deeds=(p.deeds||[]).map(e=>({...e,value:w.feeling(p,e.id)})).filter(e=>e.value);
  if(deeds.length){
    info('<h3>恩怨往来</h3><small>情分和积怨每十二年淡去一分，重逢时会影响站队和选择。</small>');
    for(const e of deeds){
      const other=w.person(e.id),detail=(e.value>0?'恩 ':'怨 ')+Math.abs(e.value)+' · '+e.reason;
      if(other)personRow(other,detail);
      else info('<small>'+e.name+'（已离开人界） · '+detail+'</small>')
    }
  }
  const book=books[p.book],item=p.item;
  if(live&&!p.home&&!p.job?.captive)volumeCard(p);
  info('<h3>功法与法宝</h3><p>'+(book?'《'+book.name+'》 · '+book.text:'暂未得到功法')+'</p><p>'+itemName(p)+'　灵材 '+p.material+'</p>');
  if(p.readings?.length)info('<small>兼修　'+p.readings.map(k=>'《'+w.bookName(k)+'》').join(' ')+'</small>');
  if(w.canChannel(p)){
    info('<h3>五行术法 · 灵息 '+(p.spirit||0)+' / '+w.spiritLimit(p)+'</h3>');
    if(live)btn('术法树 · 分支、绝式与传人',()=>spiritView.tree(p)).id='bioTree';
    for(const a of w.castableArts(p)){
      const k=spells[a.kind];
      const from=a.relic?'从'+w.relicName(item)+'借术，离手即失':a.source;
      info('<p>'+a.kind+' · '+k.name+(a.branch?' · '+w.branchName(a):'')+'　'+artStages[a.stage]+' · '+(a.relic?'历任借术 ':'出手 ')+a.casts+' 次</p><small>'+from+'　'+k.text+'，克'+k.beat+'</small>')
    }
  }else if(!p.home&&p.rank)info('<small>尚未悟法。静坐、听讲或研读遗卷可领悟术法。</small>');
  if(item){
    const t=treasures[item.type];
    info('<small>'+t.text+' '+t.power*item.level+'% · 出自'+item.maker+'<br>流传　'+item.chain.slice().reverse().join(' → ')+'</small>')
  }
  if(live){
    const pill=w.pillReady(p),chance=pill?Math.min(.99,w.odds(p)+.12):w.odds(p);
    if(!p.home)info(w.summitFull(p)?'<p>化神名额已满，修满后保留修为等候空位。</p>':'<p>下次突破成功率 '+Math.round(chance*100)+'%'+(pill?' · 含凝窍丹，按突破时库存结算':'')+'</p>');
    if(p.age>=5&&p.fateYear!==w.year)btn('赐予奇遇 · 每年一次',()=>{p.fateYear=w.year;w.adventure(p);tone(720);biography(p)})
  }
  info('<h3>平生经历</h3>');timeline(p.life)
}
function vault(){
  show('vault','藏经阁');tabs('灵宝');
  const held=w.people.filter(p=>p.item),orders=w.people.filter(p=>p.uid===p.job?.smithUid);
  const stored=w.sects.reduce((n,s)=>n+(s.relics?.length||0),0);
  btn(forgeView.flame+'<span>炼器与授宝<small>守炉 '+orders.length+'　持宝 '+held.length+'　宗藏 '+stored+'</small></span><em>›</em>',
    ()=>forgeView.browse(1),'smithEntry').id='forgeEntry';
  btn('五行灵根 · 选择下一门术法',()=>forgeView.browse(0),'primary').id='rootEntry';
  btn('功法谱 · 查看注本与传人',()=>daoBook(1),'primary');
  info('<h3>功法传承</h3>');
  for(const [i,b] of books.entries())info('<div class="row"><span>'+b.name+' · '+w.people.filter(p=>p.book===i||p.readings?.includes(i)).length+' 人</span><small>'+b.text+'</small></div>');
  info('<h3>五行术法</h3><p>打坐恢复灵息，灵脉旁更快。斗法时会挑选克制对方灵根的术法，出手越多越熟练。</p>');
  for(const [kind,art] of Object.entries(spells)){
    const list=w.people.filter(p=>p.arts?.some(a=>a.kind===kind));
    const lead=list.sort((a,b)=>b.arts.find(x=>x.kind===kind).casts-a.arts.find(x=>x.kind===kind).casts)[0];
    info('<p>'+kind+' · '+art.name+'　'+list.length+' 人习得 · 施放 '+(w.records[art.name]||0)+' 次</p><small>'+art.text+'，克'+art.beat+'</small>');
    if(lead)personRow(lead,'施法 '+lead.arts.find(a=>a.kind===kind).casts+' 次')
  }
  info('<h3>现世灵宝</h3><p>铭术 '+(w.records['法宝铭术']||0)+' 次　渡厄留术 '+(w.records['渡厄留术']||0)+' 次　借宝施术 '+(w.records['借宝施术']||0)+' 次</p>');
  btn('查看 '+held.length+' 位持宝人与法宝来历',()=>forgeView.browse(2));
  btn('宗库 · '+stored+' 件待授',()=>forgeView.browse(3))
}
function heavens(){
  show('heaven','天地演化');tabs('天地');
  btn('天地法则 · 调整本界规则',lawPage,'primary');
  btn('灵气图 · 调节一方灵气',()=>qiView.start());
  const description=w.kingdoms&&w.ageId===3?'每年雷劫落在人群附近，妖兽随劫降世。':w.era.text;
  info('<div class="era"><small>灵历 '+w.year+' 年 · 还有 '+(w.nextAge-w.year)+' 年更迭</small><h3>'+w.era.name+'　灵气 '+Math.round(w.era.qi*100)+'%</h3><p>'+description+'</p><progress value="'+(w.era.years-w.nextAge+w.year)+'" max="'+w.era.years+'"></progress></div>');
  info('<h3>天道干预</h3><small>选择时代立即生效，结束后继续按顺序轮转。</small>');
  const grid=document.createElement('div');grid.className='actions';body.append(grid);
  ages.forEach((a,i)=>{
    let b=document.createElement('button');b.textContent=a.name+' · '+a.years+' 年';
    if(i===w.ageId){b.className='primary';b.disabled=true}
    b.onclick=()=>{w.setAge(i);tone(i===3?170:660);close();refresh();note(a.name+'已至')};grid.appendChild(b)
  });
  if(w.kingdoms)btn('挑拨 · 国战与叛乱',()=>clashView.begin(),'danger').id='heavenProvoke';
  else btn('挑拨 · 选择宗门',()=>clashView.begin(),'danger').id='heavenProvoke';
  info('<h3>天地大事</h3>');timeline(w.annals)
}

function livingBook(){
  show('living','人间百态');
  panel.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:170,easing:'ease-out'});
  const living=w.people.filter(p=>!p.beast);
  const pairs=living.filter(p=>p.mate&&p.uid<p.mate);
  const scholars=living.filter(p=>p.home&&p.study);
  const teams=living.filter(p=>p.job?.social);
  const count=key=>w.records[key]||0;
  info('<div class="era"><small>灵历 '+w.year+' 年 · '+pairs.length+' 对道侣 · '+scholars.length+' 名读书人</small><div class="lifeStats">'+['开坛','巡山','围猎得胜','合修','切磋','返乡','双亲育子','乡试','返乡传艺'].map(k=>'<small>'+k+' <b>'+count(k)+'</b></small>').join('')+'</div></div>');
  btn('返回山海志',journal);
  info('<h3>此刻行踪 · 点击跟随</h3><small>金旗讲学　蓝旗巡山或返乡　红旗追猎　粉旗合修或切磋</small>');
  info('<small>闪电登峰　青盾护法或助拳　祠堂祭祖　双剑争嫡或寻仇</small>');
  info('<p>立祠 '+count('立祠')+'　争嫡 '+count('争嫡')+'　开窑 '+count('族窑开炉')+'　求援 '+count('求援')+'<br>登峰 '+count('登峰')+'　护法 '+count('护法')+'　祖祠救劫 '+count('祖祠救劫')+'</p>');
  const rank=p=>p.job.trial?3:p.job.ward||p.job.hallVisit||p.job.foe?2:1;
  teams.sort((a,b)=>rank(b)-rank(a));
  function follow(p,text){
    btn(p.name+'<small>'+text+' ›</small>',()=>{center(p);inspect(p);following=followAccess.enabled;details()},'row')
  }
  for(const p of teams){
    const a=w.jobTarget(p);
    follow(p,p.action+' · '+(a?.name||'返程中'))
  }
  if(!teams.length)info('<p>此刻无集体出行。各宗每年按人手与附近兽迹自行安排。</p>');
  info('<h3>矿场与擂台</h3><small>运矿 '+count('运矿')+'　玄铁炼器 '+count('玄铁炼器')+'　登门挑战 '+count('登门挑战')+'</small>');
  for(const p of living.filter(p=>p.duty?.trip))follow(p,p.action+' · '+(w.tripTarget(p)?.name||'玄铁矿场'));
  info('<h3>乡学 · 研读、授业、劝农</h3>');
  for(const v of w.villages){
    const group=scholars.filter(p=>p.home===v.id).sort((a,b)=>b.study-a.study);
    if(group.length)follow(group[0],v.name+' · '+schoolTitles[group[0].study]+' · 同乡学子 '+group.length)
  }
  if(!scholars.length)info('<p>村落通商积累市钱后可办学，部分启蒙孩童会留乡研读。</p>');
  info('<h3>道侣与子女</h3>');
  for(const p of pairs.slice(-10).reverse()){
    const n=living.filter(q=>q.parent===p.uid&&q.second===p.mate||q.second===p.uid&&q.parent===p.mate).length;
    personRow(p,'道侣 '+w.person(p.mate).name+' · 在世子女 '+n)
  }
  if(!pairs.length)info('<p>同乡和同门成年后，时常相遇的两人有机会结缘。</p>');
  info('<h3>人间近事</h3>');
  for(const e of w.lifeLog||[])btn('<b>'+e.year+'年</b>'+e.msg,()=>locate(e),'row')
}

function dynastyBook(tab='列国'){
  if(typeof tab!=='string')tab='列国';
  if(mode!=='dynasty'){
    show('dynasty','列国风云');
    panel.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:170,easing:'ease-out'})
  }else{body.replaceChildren();body.scrollTop=0}
  const pages=['列国','武林','宗争','灵兽','恩怨'];
  info('<div class="pages" id="dynPages"></div>');
  for(const name of pages){
    const b=btn(name,()=>dynastyBook(name),tab===name?'primary':'');
    $('#dynPages').appendChild(b)
  }
  const folk=w.people.filter(p=>!p.beast);
  const groups={
    列国:['建国','继位','国战','易主','复国','国战结算','护国出山','仙门护城','仙门护军','两国罢兵','战地救治','负伤归养','战后义诊','领药下山','灵芝入药','伤愈还乡','下山赈济','赈粮抵村'],
    武林:['武道晋阶','乡里比武','国战结算'],
    宗争:['宗门内斗','争掌决胜','叛逃入魔'],
    灵兽:['驯兽','育兽','灵兽托孤','鸣锣避兽','乡勇护仓','截回村粮','村粮归仓','衔粮入山','化形还愿','甘霖增收'],
    恩怨:['结交','赠材','积怨','雪恨','和解','结仇','知恩图报','乡里报恩','递书请和','和书获准','阵前留命','旧恩说和','旧恩罢兵','以德解怨']
  };
  const kinds=groups[tab];
  info('<div class="era"><small>灵历 '+w.year+' 年 · 历代累计</small><div class="lifeStats">'+kinds.map(k=>'<small>'+k+' <b>'+(w.records[k]||0)+'</b></small>').join('')+'</div></div>');
  const track=(p,detail)=>btn(p.name+'<small>'+detail+' ›</small>',()=>{center(p);inspect(p);following=followAccess.enabled;details()},'row');
  if(tab==='列国'){
    info('<p>村落扩建、满八人且备足十二粮后可立国。出征耗十粮，交战两国暂停互市。首都失守，属村随之易主。</p>');
    info('<small>修士赶到阵前才能支援。出身同门或有旧交时，也有机会劝双方罢兵。战后缺粮可求赈济，受伤的乡勇会去药棚。医者可用木系术法、村中灵芝或宗门灵草疗伤。</small>');
    for(const p of folk)if(p.job?.clinic)followCourt(p,'医者',p.action+' · '+w.village(p.job.clinic).name);
    for(const p of folk)if(p.job?.relief)followCourt(p,affiliation(p),p.action+' · '+w.village(p.job.relief).name);
    for(const c of w.campaigns||[]){
      const t=w.village(c.target);
      info('<h3>'+w.nation(w.village(c.from))+'攻打'+w.nation(t)+' · '+t.name+'</h3>');
      for(const p of folk.filter(p=>p.job?.campaign===c.id))followCourt(p,affiliation(p),p.action);
      for(const p of folk.filter(p=>p.duty?.army===c.id))track(p,p.action+' · '+Math.ceil(dist(p,t))+'格')
    }
    for(const v of w.villages.filter(v=>v.realm===v.id)){
      const king=w.person(v.king),land=w.villages.filter(t=>t.realm===v.id);
      info('<h3>'+w.nation(v)+' · 都城 '+v.name+'</h3>');
      if(king)track(king,'国主 · 军功 '+(king.merit||0));
      for(const t of land)btn(t.name+'<small>粮 '+t.food+' · '+(w.sect(t.patron)?.name||'自主')+'</small>',()=>goVillage(t),'row')
    }
    if(!w.villages.some(v=>v.realm))btn('尚未建国 · 查看村落发展',villageBook)
  }else if(tab==='武林'){
    info('<p>乡勇趁农闲练拳，比武和出征都能精进武道。每晋一阶，斗法伤害提高 16%。</p>');
    for(const p of folk.filter(p=>p.martial||p.action==='村口练武').sort((a,b)=>(b.martial||0)-(a.martial||0)).slice(0,16))
      track(p,martialTitles[p.martial||0]+' · '+p.action+' · 军功 '+(p.merit||0))
  }else if(tab==='宗争'){
    info('<p>争位看境界、战绩和灵兽，挚友、弟子和道侣也能助阵。失势者可能携怨投魔，挑起宗战。</p>');
    for(const p of folk.filter(p=>p.job?.contest||p.job?.exile||p.outcast))
      track(p,p.job?.exile||p.job?.contest?p.job.social+' · '+p.job.name:'叛出'+w.sect(p.outcast).name+' · '+affiliation(p))
  }else if(tab==='灵兽'){
    info('<p>武修或筑基以上修士降妖时有机会结契。主人用粮或灵材喂养，每阶增伤 9%，守护型灵兽还可减伤 16%。</p>');
    info('<p>警锣响起，乡勇持火把护仓。噬灵狼擅长潜行，村中有灵兽时能提前示警。带粮入山的妖兽若能渡劫化形，会回来替村子行雨。</p>');
    for(const p of w.people)if(hillMap.active(p)&&!hillMap.sheltering(p))followCourt(p,hillMap.verb(p),hillMap.detail(p));
    for(const v of w.villages)if(v.alarm){
      const refugee=folk.find(p=>p.home===v.id&&hillMap.sheltering(p));
      if(refugee)followCourt(refugee,'避险',v.name+' · '+refugee.action)
    }
    const owners=folk.filter(p=>p.pet);
    if(owners.length)info('<h3>灵契 · 点选跟随主人</h3>');
    for(const p of owners)track(p,p.pet.name+' · '+p.pet.level+'阶 · '+p.pet.kind).dataset.pet=p.uid
  }else{
    info('<p>修士送灵材，村民从收成里留干粮。两军交锋时，有人会为还救命之恩放对手一条生路。</p>');
    for(const p of folk)if(p.duty?.thank)followCourt(p,'乡里报恩',p.action+' · '+(w.tripTarget(p)?.name||'归途'));
    for(const p of folk)if(p.job?.shieldMate)followCourt(p,'阵前挡剑',p.action+' · '+p.job.name);
    for(const p of folk)if(p.job?.sparedBy)followCourt(p,'阵前留命',p.action+' · '+p.job.name);
    for(const p of folk)if(p.job?.repay)followCourt(p,'报恩',p.action+' · '+(w.person(p.job.repay)?.name||'故人'));
    const stories=folk.filter(p=>p.deeds?.some(e=>w.feeling(p,e.id)>2&&w.person(e.id)));
    if(stories.length)info('<h3>故人旧恩 · 点选看生平</h3>');
    for(const p of stories.slice(-5)){
      const e=p.deeds.find(e=>w.feeling(p,e.id)>2&&w.person(e.id));
      personRow(p,e.reason+' · '+e.name)
    }
    for(const p of folk.filter(p=>p.enemy&&w.person(p.enemy)).slice(-8))track(p,(p.cause||'寻仇')+' · '+p.enemyName);
    for(const p of folk.filter(p=>p.friend>p.uid).slice(-6))track(p,'挚友 · '+w.person(p.friend)?.name)
  }
  info('<h3>近事 · 点击定位</h3>');
  const events=(w.affairs||[]).filter(e=>kinds.includes(e.kind));
  if(!events.length)info('<small>近期暂无记载，关闭面板继续推演。</small>');
  for(const e of events)btn('<b>'+e.year+'年</b>'+e.msg,()=>locate(e),'row');
  btn('返回山海志',journal)
}

;
'use strict';
function tournament(){
  show('debate','天骄会 · 八人论道');
  info('<p>灵历 '+w.year+' 年，八位修士以满血化身切磋。功法、术法和法宝随身，胜负不伤真身。选一位你看好的魁首。</p>');
  btn('自选两人试招',()=>duelView.pick(null,tournament)).id='chooseSpar';
  const list=w.contenders();
  if(list.length<8)info('<small>需八名年满十二岁的炼气以上修士，当前有 '+list.length+' 人。</small>');
  else for(const p of list)btn(p.name+'<small>'+ranks[p.rank]+' · '+p.root+'灵根 · '+(w.sect(p.team)?.name||'散修')+' · '+p.wins+' 胜</small>',()=>results(p),'row');
  btn('返回修士录',legends)
}
function results(p,rounds=w.debate(),scroll=0){
  const champion=rounds[2][0].winner;
  show('results','天骄会 · 战报');
  info('<div class="era"><small>'+(champion===p?'慧眼识人 · 预测命中':'你看好的是 '+p.name)+'</small><h3>本届魁首　'+champion.name+'</h3></div>');
  function replay(m){
    const at=body.scrollTop;duelView.open(m,()=>results(p,rounds,at))
  }
  btn('回看决胜局 · 逐招试演',()=>replay(rounds[2][0]),'primary').id='watchFinal';
  btn('查看魁首生平',()=>biography(champion));
  rounds.forEach((matches,i)=>{
    info('<h3>'+['八进四','半决赛','决胜局'][i]+'</h3>');
    for(const m of matches)btn('<span>'+m.a.name+' 对 '+m.b.name+'</span><b>'+m.winner.name+'胜 · '+m.turn+'合 ›</b>',()=>replay(m),'row duel')
  });
  btn('返回修士录',legends);body.scrollTop=scroll
}
function intentText(p){
  if(hillMap.active(p))return '<p class="intent">'+hillMap.detail(p)+'</p>';
  if(p.job?.trial){
    const {rule,guards,chance,choice}=w.trialInfo(p);
    return '<p class="intent">'+rule.title+' · '+ascendView.wave(p)+'<br>护法 '+guards+' 人 · 成功率 '+Math.round(100*chance)+'%'+(choice?' · '+choice.title:'')+'</p>'
  }
  if(p.duty?.trip){
    const a=w.tripTarget(p);
    return a?'<p class="intent">'+(a.name||'玄铁矿场')+' · '+Math.ceil(dist(p,a))+' 格'+(p.duty.cargo&&!p.duty.returning?' · 运送玄铁':'')+'</p>':''
  }
  if(p.duty?.army||p.job?.exile||p.job?.contest||!p.job&&!p.duty?.to&&!p.duty?.market&&(p.pet||p.martial)){
    const j=p.job;
    const target=j?.social?w.jobTarget(p):null;
    return '<p class="intent">'+[p.home?w.nation(w.village(p.home)):'',p.martial?martialTitles[p.martial]:'',p.pet?p.pet.name+' '+p.pet.level+'阶':'',target?'前往'+target.name:'',p.outcast?'曾叛出'+w.sect(p.outcast).name:''].filter(Boolean).join(' · ')+'</p>'
  }
  if(p.duty?.market){
    const d=p.duty,t=w.village(d.pickup||d.returning?p.home:d.market);
    const guard=w.convoyGuard(p);
    return '<p class="intent">'+(d.pickup?'准备领取':'携带')+d.good+' · 距'+t.name+' '+Math.ceil(dist(p,t))+' 格'+
      (d.convoy?'<br>'+(guard?guard.name+'护送':'独自行商'):'')+'</p>'
  }
  if(p.duty?.to)return '<p class="intent">'+(p.duty.pickup?'回村领取贡品':p.duty.returning?'返回'+affiliation(p):
    '运送 '+p.duty.food+' 粮、'+p.duty.wood+' 木'+(p.duty.coins?'、市钱 '+p.duty.coins+' 串':'')+'至'+w.sect(p.duty.to).name)+'</p>';
  const target=w.jobTarget(p),title=w.post(p);
  if(!title&&!target)return '';
  const name=target?.kind?siteTitle(target):target?.name||'灵脉';
  return '<p class="intent">'+(title?title+'　':'')+(target?name+' · 相距 '+Math.round(dist(p,target))+' 格'+(p.job.load?' · 携药 '+p.job.load:''):'')+'</p>'
}
function siteStatus(a){
  if(a.kind==='cave')return '禁制中';
  if(a.settle)return '参悟中';
  return '余 '+Math.max(1,Math.ceil((a.expires-w.time)/16))+' 年'
}
function siteInfo(a){
  if(a.result)return '<p class="smithGold">'+a.result.msg+'</p>'+(a.result.n?'<small>灵历 '+a.result.year+' 年 · '+a.result.n+' 人到场</small>':'');
  if(!w.sites.includes(a))return '<p>此处机缘已散。可在天下机缘中查看得主。</p>';
  if(a.kind==='cave')return '<p>府主在世，禁制尚未解开。陨落后留下遗府，飞升后留下仙府。</p>';
  const list=w.people.filter(p=>p.job?.site===a.id);
  const bonus=a.kind==='rift'?'获得本境所需修为的 25%'+(a.relic?'。':' 和一次奇遇。'):
    '获得本境所需修为的 '+(a.kind==='legacy'?42:65)+'% 和四份灵材。'+(a.book!=null?'未修功法者可习得《'+books[a.book].name+'》。':'');
  const treasure=a.relic?'<p class="smithGold">器号 '+a.relic.id+'　'+w.relicName(a.relic)+' · '+w.artName(a.relic.sigil.kind)+
    '</p><small>得主优先佩戴。若已有同品或更高的法宝，就将遗宝交回宗库。无处存放则化为两份灵材。</small>':'';
  return '<div class="row"><b>'+siteStatus(a)+'</b><span>'+list.length+' 人争缘 · '+list.filter(p=>dist(p,a)<2).length+' 人抵达</span></div><small>首人抵达后等候一年，届时在场者比拼境界、资质、气血与运气。得主'+bonus+'</small>'+treasure
}
function opportunities(){
  show('sites','天下机缘');tabs('机缘');
  info('<div class="era"><small>本界历代</small><h3>夺缘 '+(w.records['夺缘']||0)+' 次　继府 '+(w.records['继府']||0)+' 次</h3><p>用下方「秘境」在陆地降下机缘。点击下列地点可追踪赶来的修士。</p></div>');
  for(const own of [false,true]){
    const sites=w.sites.filter(a=>(a.kind==='cave')===own);
    info('<h3>'+(own?'隐修洞府':'正在争夺')+' · '+sites.length+'</h3>');
    if(!sites.length)info('<small>'+(own?'金丹以上修士可自行开辟洞府。':'等待天地孕育，或在地图放置秘境。')+'</small>');
    for(const a of sites){
      const n=w.people.filter(p=>p.job?.site===a.id).length;
      btn('<span class="dot '+a.kind+'">◆</span>'+siteTitle(a)+'<small>'+(a.relic?w.relicName(a.relic)+' · ':'')+(own?'':n+' 人 · ')+siteStatus(a)+'</small>',()=>sitePage(a),'row')
    }
  }
  if(w.dispatches.length)info('<h3>机缘得主</h3>');
  for(const e of w.dispatches)btn('<b>'+e.year+'年</b>'+e.msg+'<small>'+e.n+'人</small>',()=>{
    if(e.relic&&forgeView.trace(e.relic))return;
    const p=w.person(e.uid);if(p)biography(p);else locate(e)
  },'row')
}
function sitePage(a,back){
  show('sitePage',siteTitle(a));
  info(siteInfo(a));
  if(w.sites.includes(a)){
    btn('在地图查看',()=>{
      select(0);center(a);
      if(a.relic)scale=Math.max(scale,8);
      if(width>620)cx+=Math.min(162,width*.22)/scale;
      else cy+=height*.13/scale;
      inspect(a)
    },'primary');
    if(a.relic){
      forgeView.siteRelic(a);
      info('<h3>争缘者</h3>')
    }
    if(a.kind==='cave'){
      const owner=w.person(a.owner);if(owner)personRow(owner,'府主')
    }else{
      const list=w.people.filter(p=>p.job?.site===a.id).sort((p,q)=>dist(p,a)-dist(q,a));
      for(const p of list)personRow(p,(w.sect(p.team)?.name||'散修')+' · '+(dist(p,a)<2?'已抵达':Math.round(dist(p,a))+' 格'))
    }
  }
  if(back)btn('返回宗库',back).id='riftBack';
  btn('返回天下机缘',opportunities)
}
function hall(s){
  show('hall',s.name+' · 宗门职司');
  if(s.ruin){info('<p>山门已破，丹房停用。</p>');return btn('返回山海志',journal)}
  const order=w.kilnOrder(s);
  info('<p>可用玄铁 '+w.freeIron(s)+' 份'+(order?.job.fuel==='iron'?' · 另有 1 份已预留':'')+'。每件法宝可用一份玄铁淬炼，增伤 10%。</p>');
  btn('器炉 · '+(order?order.name+'正掌炉':'查看人选')+'　宗藏 '+(s.relics?.length||0)+' 件',()=>forgeView.browse(1,{query:s.name})).id='hallForge';
  info('<div class="era"><small>丹房 · '+(!s.alchemist?'待任命丹师':s.brewEnd?'灵历 '+s.brewEnd+' 年出炉':s.pills>6?'丹药充足':'等待药材')+'</small><h3>灵草 '+s.herbs+' 株　凝窍丹 '+s.pills+' 枚</h3><p>每炉耗五株灵草，两年成丹三枚。宗库资助时多出两枚。筑基起突破时自动服用，成功率加 12 个百分点，最高 99%。</p></div>');
  for(const [key,name] of [['chief','掌门'],['alchemist','丹师']]){
    const p=w.person(s[key]);
    if(p)personRow(p,name);else info('<p>'+name+'空缺，等待来年选任。</p>')
  }
  officeRows(s);
  info('<h3>采药门人</h3>');
  const team=w.people.filter(p=>p.job?.hall===s.id);
  if(team.length)for(const p of team)personRow(p,p.job.load?'携药 '+p.job.load+' 株归山':p.action);
  else info('<small>库存低于十二株时，闲暇门人会去附近的无主或本宗灵脉采药。</small>');
  btn('山门建设与附庸',()=>estatePage(s));
  btn('返回宗门',()=>inspect(s))
}
function updateLawSelection(){
  for(const b of body.querySelectorAll('[data-law-key]')){
    const active=Number(b.dataset.index)===w.lawIndex(b.dataset.lawKey);
    b.classList.toggle('primary',active);b.setAttribute('aria-pressed',String(active))
  }
}
function lawPage(){
  show('laws','天地法则');
  info('<p>仅影响世界 '+slot+'。修改即时生效，已经出现的机缘会保留到结束。</p>');
  if(assist.lawHint)info(assist.lawHint);
  const presets={'凡尘岁月':[0,2,4,1,1],'万道争鸣':[3,3,3,4,4],'天地初始':[2,2,2,2,2]};
  function apply(changes,hz){
    if(w.setLaws(changes)){updateLawSelection();tone(hz)}
  }
  for(const [key,law] of Object.entries(laws)){
    const field=document.createElement('div');field.className='law';
    const label=document.createElement('label');label.textContent=law.name;field.append(label);
    law.values.forEach((value,i)=>{
      const b=document.createElement('button');b.textContent=key==='luck'||key==='herb'?value:value+'×';
      b.setAttribute('aria-label',law.name+' '+b.textContent);
      b.dataset.lawKey=key;b.dataset.index=i;
      const multiplier=key!=='luck'&&key!=='herb';
      if(multiplier&&i!==2)b.className='assistRate';
      b.onclick=()=>{
        const edit=()=>apply({[key]:i},460+i*60);
        if(multiplier&&i!==2)assist.run('法则倍率',edit);
        else if(!multiplier||followAccess.enabled)edit()
      };
      field.append(b)
    });
    body.append(field)
  }
  updateLawSelection();daoLaws();info('<h3>法则预设</h3><small>预设只调整上方五项基础法则，保留扩散与化神名额。</small><div class="presets"></div>');
  for(const [name,values] of Object.entries(presets)){
    const changes=Object.fromEntries(Object.keys(laws).map((key,i)=>[key,values[i]]));
    const el=btn(name,()=>assist.run('法则预设',()=>apply(changes,520)),'assistTool');
    $('.presets').append(el)
  }
  btn('保存法则并返回地图',async()=>{if(await save())close()},'primary')
}
function slots(){
  show('slots','我的世界');
  info('<p>切换前自动保存当前世界。各世界的地图、规则和人物独立保存。</p>');
  for(let n=1;n<=3;n++){
    let data;
    try{
      const raw=thunderToy.storage.getItem(slotKey(n));
      if(n===slot&&!readError)data=w;
      else if(raw)data=World.load(raw)
    }catch{info('<p>世界 '+n+' 无法读取，已保留原档。</p>');continue}
    info('<h3>世界 '+n+(slot===n?' · 当前':'')+'</h3>');
    if(!data){btn('在空位开辟世界',()=>newSlot(n,false));continue}
    info('<small>灵历 '+data.year+' 年 · 生灵 '+data.people.length+(data.kingdoms?' · 国家 '+data.capitals().length:' · 宗门 '+data.sects.filter(s=>!s.ruin).length)+' · 种子 '+data.seed+'</small>');
    if(n!==slot)btn('进入世界 '+n,()=>enterSlot(n,data,false),'primary');
    else btn('重新开辟当前世界',()=>newSlot(n,true),'danger')
  }
  btn('返回设置',menu)
}
async function enterSlot(n,next,create){
  if(restoringSlots||switchingSlots)return;
  const entries=[];
  try{
    if(slot!==n&&!readError)entries.push([slotKey(slot),realmStorage.save(w)]);
    if(create)entries.push([slotKey(n),realmStorage.save(next)]);
    entries.push([slotPrefix+'.active',String(n)]);
    const pending=thunderToy.storage.write(entries);
    if(pending){
      switchingSlots=true;document.body.inert=true;
      await pending
    }
  }catch(error){
    console.warn('世界切换保存失败',error);
    note('未能写入存档，已留在原世界。请检查浏览器存储权限与空间');
    return
  }finally{
    if(switchingSlots){switchingSlots=false;document.body.inert=false}
  }
  slot=n;readError=false;w=next;bgRev=-1;paused=!followAccess.enabled&&customLifespan(w);speed=1;dtSum=0;
  select(0);home();refresh();
  note(paused?assist.lifeHint:'已进入世界 '+slot)
}
function vacantTribeSlot(match){
  try{
    for(let n=1;n<=3;n++)if(slot!==n&&thunderToy.storage.getItem(slotKey(n))==null){
      newSlot(n,false,match);return
    }
  }catch{return note('无法读取存档，已保留当前世界')}
  slots();note('没有空位，可进入其他世界或自行选择重新开辟')
}
function newSlot(n,replace,match){
  show('new','开辟世界 '+n);
  const seed=freshWorldSeed(w.seed);
  info('<p>'+(replace?'确认后会覆盖当前世界，其他存档不受影响。':'')+'已随机生成新种子。输入相同种子可复现初始地形。</p><input type="number" aria-label="世界种子" autocomplete="off" min="0" max="4294967295" value="'+seed+'">');
  const keys=match?.keys||w.tribeList().map(t=>t.key),size=match?.size||8;
  if(match)info('<p>将在空存档开战，当前世界会先自动保存。</p>');
  const options=tribeEdition?['pioneers','tribes',false,true]:kingdomEdition?['kingdoms',false,'pioneers',true]:['pioneers',false,'kingdoms',true];
  for(const empty of match?['tribes']:options){
    const label=empty==='kingdoms'?'五国争霸 · 人妖魔巫冥':empty==='pioneers'?'凡人开荒 · 放下三十人'+(assist.canObserve?'自动观世':''):
      empty==='tribes'?w.bannerMatch(keys)+' · 每旗 '+size+' 人':empty?'无人山海':'三宗鼎立';
    const choice=btn(label+(replace?' · 确认覆盖':''),async()=>{
      const seed=$('input').valueAsNumber;
      if(!Number.isInteger(seed)||seed<0||seed>4294967295)return note('请输入 0 到 4294967295 的整数');
      const next=new World(seed,!!empty);
      if(empty==='kingdoms')next.startKingdoms();
      if(empty==='pioneers')next.scatterMortals();
      if(empty==='tribes'){
        const result=next.startTribes(keys,size);
        if(!result.ok)return note(result.reason)
      }
      await enterSlot(n,next,true);
      if(w===next&&empty==='tribes')tribeView.live();
      if(w===next&&empty==='pioneers'&&assist.canObserve)sceneWatch.start()
    },replace?'danger':'primary')
    if(typeof empty==='string')choice.id=empty
  }
  if(match)btn('返回布阵',()=>tribeView.prepare(match));
  else btn('返回存档',slots)
}

;
﻿'use strict';
// A small set of shared marks for the map, pins and tracking sheet.
const courtMap=(()=>{
  const symbols={
    hammer:['#ffbc67','000111000/001221100/000122110/000112211/001101110/011000100/110000000/100000000/001111111'],
    chest:['#ffd364','000111000/011111110/112212211/122212221/111111111/121222121/121212121/111111111/000000000'],
    cages:['#ffb063','001111100/011000110/010000010/111111111/121212121/121212121/121212121/111111111/010000010'],
    seal:['#ffd557','000111000/001212100/000111000/011111110/111111111/122121221/121212121/122121221/111111111'],
    truce:['#aaffdc','010000000/011111110/012222211/012211221/012222211/011111110/010000000/010000000/010000000'],
    coin:['#ffe074','001111100/012222210/122111221/121000121/121000121/121000121/122111221/012222210/001111100'],
    eye:['#d1a1ff','000000000/000111000/011222110/112212211/122111221/112212211/011222110/000111000/000000000'],
    key:['#81fed9','000011110/000112211/000120021/000112211/001111110/011100000/112110000/111000000/010100000']
  };
  function mark(p){
    const j=p.job;
    if(!j)return;
    if(j.smithUid)return p.uid===j.smithUid?'hammer':'gem';
    if(j.shieldMate)return 'shield';
    if(j.rob)return 'blades';
    if(j.recoverGoods)return 'shield';
    if(j.clinic)return j.open?'heart':'leaf';
    if(j.writ)return j.sealed?'key':'seal';
    if(j.writFrom)return 'truce';
    if(j.petition)return 'letter';
    if(j.care)return 'leaf';
    if(j.pardon)return 'key';
    if(j.repay)return 'heart';
    if(j.campaign)return j.social==='下山劝和'?'truce':'shield';
    if(j.relief)return j.wait?'heart':'cart';
    if(j.front)return j.cargo?'cart':p.uid===j.front?'flag':'blades';
    if(j.border)return 'gem';
    if(j.restore)return 'shrine';
    if(j.studyScroll)return j.scribe?'scroll':'study';
    if(j.cache||j.haul)return 'chest';
    if(j.talk)return 'truce';
    if(j.captive||j.gaoler)return 'cages';
    if(j.rescue||j.ransom)return 'key';
    if(j.levy||j.returnCargo)return 'coin';
    if(j.spy)return 'eye';
    if(j.office)return 'seal';
    if(j.watch)return 'shield';
    if(j.sparedBy)return 'heart';
    if(j.homeward)return 'flag'
  }
  function verb(p){
    const j=p.job;
    if(hillMap.active(p))return hillMap.verb(p);
    if(p.duty?.thank)return p.duty.returning?'还粮':p.duty.wait?'谢恩':'送粮';
    if(p.duty?.unload)return p.duty.goods?'入村':p.duty.hits?'卸货':'接船';
    if(j?.pickFair)return j.pickFair==='fetch'?j.wait?'验货':'取货':j.wait?'交货':'送货';
    if(j?.fair)return p.action==='布置会场'?'布席':j.wait?'开席':'赴会';
    if(j?.shieldMate)return j.met?'掩护':'挡剑';
    if(j?.sparedBy)return '留命';
    if(j?.torch||p.duty?.torch)return p.action==='点亮心灯'?'燃灯':'传灯';
    if(p.duty?.guardFor)return p.action==='迎战劫匪'?'迎敌':'押镖';
    if(p.duty?.convoy)return p.action==='守住货担'?'护货':p.duty.returning?'返乡':'商队';
    if(!j)return '';
    if(j.smithUid)return j.wait?j.smithUid===p.uid?'铭术':'守炉':'赴炉';
    if(j.rob)return j.wait?'劫镖':'盯梢';
    if(j.recoverGoods)return '追赃';
    if(j.haul?.stolenFrom)return p.team===j.haul.home?'追回':'携赃';
    if(j.clinic)return j.pickup?'取药':j.open?j.patient?'疗伤':'义诊':'出诊';
    if(j.writ)return j.sealed?j.wait?'开锁':'持令':j.wait?'盖印':'领令';
    if(j.writFrom)return '放归';
    if(j.petition)return j.wait?'呈书':'请和';
    if(j.care)return j.wait?'疗伤':j.cargo?'送药':'取药';
    if(j.reunion)return '说和';
    if(j.pardon)return p.action==='私开囚锁'?'开锁':'劫囚';
    if(j.repay)return j.wait?'谢恩':'报恩';
    if(j.campaign)return j.social==='下山劝和'?'止戈':j.defense?'护城':'护军';
    if(j.relief)return j.wait?'施粥':j.cargo?'赈灾':'领粮';
    if(j.front)return j.cargo?'运粮':j.rally?'点兵':j.arrived?j.spring!=null?'护脉':'围山':'出征';
    if(j.border)return p.action==='界碑议事'?'划界':j.pickup?'取礼':j.request?'借脉':'守脉';
    if(j.restore)return p.action==='重立祖庭'?'复宗':'归山';
    if(j.studyScroll)return j.scribe?'著书':'研读';
    if(j.cache||j.haul)return j.haul?'运宝':j.wait?'开箱':'寻宝';
    if(j.talk)return p.action==='会盟议和'?'议和':'赴会';
    if(j.captive||j.gaoler)return j.jailed?'囚禁':'押俘';
    if(j.ransom)return '赎人';
    if(j.rescue)return '营救';
    if(j.spy)return j.spy==='gate'?'拆阵':'接头';
    if(j.levy)return '进贡';
    if(j.office)return '争印';
    if(j.watch)return '守山';
    if(j.branch)return p.action==='搭建山门'?'开山':'分家';
    if(j.meeting)return '密会';
    if(j.plot)return ({窃取法宝:'窃宝',暗破山防:'破阵',离间挚友:'离间',掉包经卷:'换卷',矫令撤军:'矫令'})[j.scheme]||'盗丹';
    if(j.demand)return '索宝';
    if(j.leverage)return j.coerce?'胁迫':'告发';
    if(j.shift)return '化形';
    if(j.demon)return '心魔';
    if(j.comfort)return '护心';
    return ''
  }
  // A pair or a crew shares one map label once the participants have gathered.
  function gathering(p){
    const j=p.job;
    if(hillMap.sheltering(p))return 'shelter'+p.home;
    if(p.duty?.convoy)return 'caravan'+p.uid;
    if(p.duty?.guardFor)return 'caravan'+p.duty.guardFor;
    if(!j)return;
    if(j.clinic&&j.open)return 'tent'+j.clinic;
    if(j.smithUid&&dist(p,j)<=2)return 'kiln'+j.smithUid;
    if(j.rob&&j.wait)return 'caravan'+j.rob;
    if(j.captive&&j.jailed)return 'cell'+p.uid;
    if(j.fair&&!j.pickFair&&dist(p,w.sect(j.fair))<11)return 'fair'+j.host;
    if(j.care&&p.action==='包扎俘伤')return 'cell'+j.care;
    if(j.pardon&&p.action==='私开囚锁')return 'cell'+j.pardon;
    if(j.front&&!j.cargo)return 'column'+j.front;
    if(j.talk&&p.action==='会盟议和')return 'talk'+Math.min(p.uid,j.talk);
    if(j.office&&p.action==='堂前争印')return 'office'+p.team;
    if(j.spy&&p.action==='竹林接头')return 'spy'+Math.min(p.uid,j.link);
    if(j.border&&p.action==='界碑议事')return 'border'+j.spring;
    if(j.restore&&p.action==='重立祖庭')return 'altar'+j.restore;
    if(j.branch&&p.action==='搭建山门')return 'branch'+j.branch;
    if(j.meeting&&p.action==='派系密会')return 'council'+j.meeting
  }
  function inScene(focus,p){
    const j=focus.job,h=p.job;
    if(j?.smithUid&&j.smithUid===h?.smithUid)return true;
    if(focus.duty?.repel===p.uid||p.duty?.repel===focus.uid||focus.duty?.repel&&focus.duty.repel===p.duty?.repel)return true;
    if(focus.prowl?.village&&focus.prowl.village===p.home&&hillMap.sheltering(p))return true;
    const cart=a=>a.duty?.convoy?a.uid:a.duty?.guardFor||a.job?.rob;
    if(focus.duty?.thank===p.uid||p.duty?.thank===focus.uid||j?.sparedBy===p.uid||h?.sparedBy===focus.uid)return true;
    if(cart(focus)&&cart(focus)===cart(p)||j?.recoverGoods===p.uid||h?.recoverGoods===focus.uid)return true;
    if(j?.fair&&h?.host===j.host&&j.fair===h.fair)return true;
    if(j&&[j.writ,j.writFrom,j.petition,j.care,j.pardon,j.repay,j.gaoler,j.ransom,j.rescue,j.link,j.talk,j.plot,j.opponent,j.comfort,j.leverage,j.peer,
      j.keeper,j.border,j.mentor,j.patient,j.demon].includes(p.uid))return true;
    if(j?.front&&j.front===h?.front||j?.meeting&&j.meeting===h?.meeting||j?.branch&&j.branch===h?.branch||
      j?.campaign&&(j.campaign===h?.campaign||j.campaign===p.duty?.army)||j?.restore&&j.restore===h?.restore)return true;
    if(h?.writ===focus.uid||h?.care===focus.uid||focus.duty?.clinic===p.uid||p.duty?.clinic===focus.uid||h?.pardon===focus.uid||h?.comfort===focus.uid||
       h?.plot===focus.uid||h?.repay===focus.uid||h?.border===focus.uid)return true;
    return focus.spellTrace?.target===p.uid||p.spellTrace?.target===focus.uid||
      ['斗法','降妖','寻仇'].includes(focus.action)&&p.team!==focus.team
  }
  function pose(p){
    const j=p.job;
    if(j?.site&&mode==='site'&&focus?.relic&&focus.id===j.site&&dist(p,focus)<2){
      const slot=w.people.filter(q=>q.uid<p.uid&&q.job?.site===j.site).length;
      return {x:focus.x+[-6.8,6.8,-5.4,5.4][slot%4],y:focus.y+(slot<2?-1:5)}
    }
    if(j?.smithUid&&dist(p,j)<=2)return {x:j.x+(j.smithUid===p.uid?-6.3:6.3),y:j.y+1};
    if(j?.pickFair==='carry'&&j.wait){
      const host=w.person(j.host);
      if(host&&dist(p,host)<4.6)return {x:host.x+6.5,y:host.y+.8}
    }
    if(j?.shieldMate){
      const q=w.person(j.shieldMate);
      if(q&&dist(p,q)<3.8)return {x:q.x+(p.x<q.x?-5.7:5.7),y:q.y+.6}
    }
    if(p.duty?.repel){
      const q=w.person(p.duty.repel);
      if(q&&dist(p,q)<4.3)return {x:q.x+(p.x<q.x?-5.6:5.6),y:q.y+1+(p.duty.flank?-3.6:.7)}
    }
    if((p.duty?.torch||j?.torch)&&p.action==='点亮心灯'){
      const a=lightMap.site(p);
      if(a)return {x:a.x-5,y:a.y+1}
    }
    if(p.duty?.guardFor||j?.rob||j?.recoverGoods){
      const q=w.person(p.duty?.guardFor||j?.rob||j?.recoverGoods);
      if(q&&dist(q,p)<4){
        const forward=q.left?-1:1;
        const delta=j?.rob&&w.convoyGuard(q)?8.4:4.6;
        return {x:q.x+forward*delta,y:q.y+.5}
      }
    }
    if(p.duty?.clinic&&['药棚候诊','接受医治'].includes(p.action)){
      const healer=w.person(p.duty.clinic),tent=healer?.job?.tent;
      if(tent){
        const slot=w.people.filter(a=>a.duty?.clinic===healer.uid&&a.uid<p.uid).length;
        return {x:tent.x-3.3+(slot%3)*3.8,y:tent.y+4+Math.floor(slot/3)*4}
      }
    }
    if(j?.care&&p.action==='包扎俘伤'){
      const q=w.person(j.care);
      if(q?.job?.jailed)return {x:q.x+6.7,y:q.y+1}
    }
    if(j?.writ&&p.action==='验令开锁'){
      const q=w.person(j.writ);
      if(q?.job?.jailed)return {x:q.x-6.2,y:q.y+1.3}
    }
    if(j?.pardon&&p.action==='私开囚锁'){
      const q=w.person(j.pardon);
      if(q?.job?.jailed)return {x:q.x-6.8,y:q.y+.6}
    }
    if(j?.wait&&(j.repay||j.appointment)||p.duty?.thank&&p.duty.wait){
      const q=w.person(p.duty?.thank||j?.repay||j?.plot);
      if(q&&dist(p,q)<3.2)return {x:q.x+(p.x<q.x?-5.9:5.9),y:q.y+1}
    }
    if(j?.border&&p.action==='界碑议事'){
      const v=w.springs[j.spring];
      return {x:v.x+(j.request?-4.5:4.5),y:v.y+4.5}
    }
    if(j?.talk&&p.action==='会盟议和')return {x:j.x+(j.ask?-3.6:3.6),y:j.y-.67};
    if(j?.spy&&p.action==='竹林接头')return {x:j.x+(j.spy==='meet'?-2.5:2.5),y:j.y};
    if(j?.restore&&p.action==='重立祖庭')return {x:j.x,y:j.y+2};
    return p
  }
  function pole(b,x,y,t,c,cloth){
    b(x,y-24,1,23,'#502b27');b(x-1,y-25,3,3,'#ffcd70');
    for(let i=1;i<13;i++){
      const f=y-22+Math.round(Math.sin(t*4+i*.45));
      b(x+i,f,1,9,'#293447');b(x+i,f+1,1,7,c);
      if(i>3&&i<10)b(x+i,f+4,1,1,cloth);
      if(i===6||i===7)b(x+i,f+2,1,5,cloth)
    }
  }
  function kiln(b,j,t){
    const x=Math.round(j.x*U),y=Math.round(j.y*U)+1;
    oval(g,x,y,22,6,'#18273199');
    const furnace=mapArt.draw(g,'炼器炉',x,y+2,23);
    if(!furnace){
      b(x-11,y-1,23,4,'#34232d');b(x-10,y-1,21,2,'#af6343');
      for(const d of [-1,1]){
        b(x+d*8-2,y-13,5,13,'#492a32');b(x+d*8-1,y-12,3,11,'#975240');
        b(x+d*10-2,y-14,4,6,'#ffc474');b(x+d*10-2,y-14,4,2,'#9a6649')
      }
      b(x-7,y-12,15,12,'#54303a');b(x-5,y-10,11,10,'#251c2b');
      for(let i=-4;i<=4;i++){
        const h=j.wait?8-Math.abs(i)+Math.sin(i*3+t*12)*2:2;
        b(x+i,y-h,1,h,j.wait?'#ff6a2c':'#ca5337');
        if(j.wait)b(x+i,y-h*.6,1,h*.6,i%2?'#ffdc72':'#fff1aa')
      }
      b(x-9,y-14,19,4,'#57312c');b(x-8,y-14,17,2,'#ffc96a');
      b(x-6,y-16,13,2,'#442635');b(x-5,y-16,11,1,'#f7964d');
    }
    if(j.wait){
      const a=y-(furnace?25:22)+Math.sin(t*6)*2;
      if(furnace)for(let i=-2;i<=2;i++)b(x+i,y-4+Math.sin(t*12+i),1,2,'#ffde6c');
      for(let i=-3;i<=3;i++)b(x+i,a-3+Math.abs(i),1,7-2*Math.abs(i),i<0?'#b2fff4':'#f8d16e');
      for(let i=0;i<9;i++)b(x+Math.cos(i*2+t)*9,y-14-(i*5+t*11)%16,1,1,'#fff1b4');
      b(x-9,y+4,19,2,'#30232a');b(x-9,y+4,19*j.wait/kilnTicks,1,'#ffc653')
    }
  }
  function heralds(b,actors,t){
    const seen=new Set();
    for(const p of actors){
      const j=p.job;
      if(j.smithUid&&dist(p,j)<=2&&!seen.has('kiln'+j.smithUid)){
        seen.add('kiln'+j.smithUid);kiln(b,j,t)
      }
      if(j.clinic&&j.open&&dist(p,j)<3){
        const x=j.x*U,y=j.y*U;
        oval(g,x,y,22,7,'#18303a99');
        if(!mapArt.draw(g,'义诊',x,y+5,46)){
          for(const dx of [-18,17]){
            b(x+dx-1,y-20,3,25,'#533130');b(x+dx,y-17,1,20,'#cc9754')
          }
          for(let i=-22;i<=22;i++){
            const rise=Math.abs(i)*.36;
            b(x+i,y-30+rise,1,12-rise*.45,'#313d4a');
            b(x+i,y-29+rise,1,10-rise*.45,Math.floor((i+22)/6)%2?'#57c18f':'#f8e3aa');
            b(x+i,y-18+rise*.5,1,3,'#265f58')
          }
          b(x-6,y-29,13,12,'#5b3828');b(x-5,y-28,11,10,'#fff7cf');
          for(let i=-3;i<=3;i++){
            b(x+i,y-23,1,2,'#248360');b(x,y-23+i,2,1,'#248360')
          }
        }
        b(x-13,y+10,27,4,'#744639');b(x-13,y+9,27,2,'#ffcf88');
        for(const dx of [-12,11])b(x+dx,y+13,2,3,'#5e3c31')
      }
      if(j.campaign&&j.arrived!=null&&['结阵护城','军前护阵'].includes(p.action)){
        const x=p.x*U,y=p.y*U;
        const hue=j.defense?'#8dfcf3':'#ffe595';
        g.save();
        g.strokeStyle=hue;g.lineWidth=.9;g.setLineDash([4,2]);g.lineDashOffset=-5*t;
        g.beginPath();g.ellipse(x,y,15,6,0,0,Math.PI*2);g.stroke();
        g.globalAlpha=.19;g.fillStyle=hue;
        g.beginPath();g.ellipse(x,y,15,23,0,Math.PI,2*Math.PI);g.fill();g.restore();
        for(let i=0;i<=32;i++){
          const a=i*Math.PI/32;
          b(x+15*Math.cos(a),y-23*Math.sin(a),1.5,1.5,i%5===0?'#fff9df':hue)
        }
      }
      if(j.front===p.uid&&j.rally&&p.action==='山前列队'){
        const x=j.x*U,y=j.y*U;
        oval(g,x,y,22,5,'#163338aa');
        for(const side of [-1,1]){
          const dx=x+side*22;
          if(!mapArt.draw(g,'战鼓',dx,y+4,13)){
            b(dx-4,y-7,9,8,'#4e232d');b(dx-3,y-5,7,5,'#a3472a');b(dx-4,y-7,9,2,'#e7b765');
            b(dx-4,y,9,2,'#e7b765');b(dx-3,y+2,2,3,'#59353b');b(dx+2,y+2,2,3,'#59353b');
          }
          const hit=y-11+Math.sin(t*12)*2;
          b(dx-2,hit-1,5,2,'#f4cf93');b(dx-3,hit-2,3,3,'#ff6440')
        }
      }
      if(j.border&&p.action==='界碑议事'&&!seen.has('lease'+j.spring)){
        seen.add('lease'+j.spring);
        const v=w.springs[j.spring],x=v.x*U,y=(v.y+4)*U;
        const left=w.sect(j.request?p.team:j.foreign),right=w.sect(j.request?j.foreign:p.team);
        pole(b,x-25,y,t,left.color,'#ffe9aa');pole(b,x+17,y,t,right.color,'#ffe9aa');
        oval(g,x,y,9,3,'#24373a99');
        if(!mapArt.draw(g,'界碑',x,y+1,18)){
          b(x-8,y-14,17,16,'#493c39');b(x-6,y-15,13,15,'#82766b');
          b(x-4,y-14,9,13,'#eed997');b(x-7,y-2,15,3,'#614736');
          b(x-3,y-13,7,10,'#d3c89d');b(x-6,y-1,13,2,'#674d41');
          b(x-2,y-10,5,1,'#b84032');b(x,y-11,1,7,'#b84032');b(x-2,y-7,5,1,'#b84032')
        }
      }
      if(j.restore&&p.action==='重立祖庭'&&!seen.has('altar'+j.restore)){
        seen.add('altar'+j.restore);
        const s=w.sect(j.restore),x=Math.round(s.x*U),y=Math.round(s.y*U+4);
        pole(b,x-22,y-2,t,s.color,'#fff8da');pole(b,x+15,y-2,t,s.color,'#fff8da');
        oval(g,x,y,14,4,'#574139');oval(g,x,y-2,12,3,'#a28760');
        b(x-6,y-9,13,6,'#462331');b(x-8,y-10,17,3,'#de8642');b(x-4,y-7,9,3,'#ba6435');
        for(let i=-3;i<=3;i++){
          const h=5+3*Math.sin(9*t+i*.8)-Math.abs(i);
          b(x+i*2,y-10-h,2,h,'#ff6d30');b(x+i*2,y-10-h*.5,2,h*.5,'#ffef79')
        }
        for(let i=0;i<5;i++)b(x+4*Math.sin(i*5+t),y-10-(i*5+t*16)%26,1,2,'#fffda4')
      }
      if(j.captive&&j.jailed){
        const x=Math.round(p.x*U),y=Math.round(p.y*U);
        oval(g,x,y,14,5,'#291d29aa');
        b(x-10,y-20,21,19,'#31202c');b(x-11,y-22,23,3,'#663931');
        for(let i=-3;i<=3;i++)b(x+3*i-1,y-25+Math.abs(i),3,3,i%2?'#536278':'#78899c');
        b(x-2,y-24,5,3,'#f2ad61')
      }
      const id=j.office?'office'+j.team:j.talk?'talk'+Math.min(p.uid,j.talk):0;
      if(!id||seen.has(id)||!['堂前争印','会盟议和'].includes(p.action))continue;
      seen.add(id);
      const s=w.sect(p.team),x=Math.round((j.office?s.x:j.x)*U),y=Math.round((j.office?s.y-6:j.y)*U);
      const left=j.office?s:w.sect(j.ask?p.team:j.foreign),right=j.office?s:w.sect(j.ask?j.foreign:p.team);
      oval(g,x,y,24,8,'#19243999');oval(g,x,y,22,6,'#d8b678');oval(g,x,y,21,5,j.office?'#7e392c':'#205054');
      pole(b,x-21,y-2,t,left?.color||'#c9ffcc','#fff2cc');
      pole(b,x+16,y-2,t,right?.color||'#c9ffcc','#fff2cc');
      if(mapArt.draw(g,j.office?'掌印案':'议和案',x,y+5,21))continue;
      b(x-10,y,21,3,'#592629');b(x-10,y-2,21,2,'#e29e68');
      b(x-8,y+3,2,3,'#63372e');b(x+7,y+3,2,3,'#63372e');
      if(j.office){
        b(x-3,y-8,7,6,'#822635');b(x-2,y-8,5,5,'#ffe283');b(x-1,y-10,3,3,'#fcab34')
      }else{
        b(x-6,y-5,13,3,'#fff2ce');b(x-6,y-6,1,5,'#c98448');b(x+6,y-6,1,5,'#c98448');b(x+2,y-4,2,2,'#b83c25')
      }
    }
  }
  function actor(p,x,y,b,t){
    const j=p.job||p.duty;
    if(j.shieldMate){
      const q=w.person(j.shieldMate);
      const side=q&&q.x*U>x?-1:1;
      for(let i=-7;i<=7;i++){
        const dy=5-i,dx=(9-i*i*.092)*side;
        b(x+dx,y-dy,2,1,i%3?'#7cf8da':'#fff5bc');
        b(x+dx+2*side,y-dy,1,1,'#126971')
      }
      if(q){
        const a=q.x*U,c=q.y*U;
        for(let i=0;i<5;i++){
          const k=(t*.86+i*.2)%1;
          b(x+(a-x)*k,y+(c-y)*k-4-Math.sin(k*Math.PI)*5,1.5,1.5,'#fff2a7')
        }
        oval(g,a,c+1,9,3,'#f3ae69a8');oval(g,a,c,7,1,'#6e4436')
      }
    }else if(j.thank){
      const q=w.person(j.thank),giving=j.wait&&q&&p.action==='当面谢恩';
      const side=giving?(q.x*U<x?-1:1):p.left?-1:1;
      const u=x+side*(giving?5+Math.min(j.wait,6):6),v=y-(giving?7:4)+Math.sin(t*5);
      if(giving){
        const ax=Math.round(q.x*U),ay=Math.round(q.y*U);
        oval(g,ax,ay+1,8,2,'#ffe999a8');oval(g,ax,ay+1,6,1,'#785236');
        const yy=ay-19+Math.sin(t*7);
        b(ax-4,yy,3,4,'#f09168');b(ax,yy,3,4,'#f09168');b(ax-3,yy+2,5,3,'#ffe18d');b(ax-1,yy+5,1,1,'#ffe18d')
      }
      b(u-5,v-2,11,5,'#573629');b(u-4,v-1,9,5,'#ac6f35');b(u-3,v+1,7,1,'#ebbf65');
      for(const i of [-3,0,3]){
        b(u+i-1,v-5+Math.abs(i)/3,3,4,'#fff5bb');b(u+i,v-4,1,3,'#ce8047')
      }
      b(u-5,v-3,11,2,'#f5b54a');b(u-3,v-7,7,1,'#865133');
      for(const i of [-4,4])b(u+i,v-6,1,4,'#aa6b32');
      if(giving)for(let i=0;i<3;i++)b(u+Math.sin(t*4+i*3)*4,v-8-(t*10+i*3)%10,2,2,'#fdf079')
    }else if(j.writ){
      const verify=j.sealed&&j.wait,dx=verify||!p.left?1:-1;
      const u=x+dx*(verify?9:6),v=y-(j.wait?16:10)+Math.sin(t*6);
      b(u-4,v-6,9,12,'#42313a');b(u-3,v-5,7,10,'#ffedb0');
      b(u-5,v-6,11,2,'#99633a');b(u-5,v+5,11,2,'#99633a');
      b(u-2,v-3,4,1,'#784129');b(u-2,v-1,4,1,'#784129');
      if(j.sealed){
        b(u-2,v+1,4,3,'#a92336');b(u-1,v+2,2,1,'#fff79f');
        const k=u+6+Math.sin(t*8)*2;
        b(k,v,7,2,'#ffe679');b(k+5,v+2,2,2,'#ffe679');
        b(k-3,v-2,5,5,'#9effd3');b(k-2,v-1,3,3,'#25524d')
      }else if(j.wait){
        b(u-3,v-14+j.wait,6,5,'#9b2337');b(u-2,v-16+j.wait,4,3,'#69e3b6')
      }
    }else if(j.petition){
      const side=p.left?-1:1,xx=x+side*(j.wait?9:6),yy=y-(j.wait?15:8)+Math.sin(t*6);
      b(xx-5,yy-4,11,8,'#60352b');b(xx-4,yy-3,9,6,'#fff1b5');
      for(let i=-4;i<5;i++)b(xx+i,yy-Math.abs(i)*.7,1,1,'#ae6945');
      b(xx-1,yy,3,2,'#c33729');
      if(j.wait)for(let i=0;i<3;i++)b(xx+Math.cos(i*3+t*3)*5,yy-5-(t*9+i*3)%11,2,2,'#fff8ac')
    }else if(j.care){
      const dressing=p.action==='包扎俘伤';
      const u=x+(dressing?-10:p.left?-7:7),v=y-6+Math.sin(t*6);
      if(!mapArt.draw(g,'药箱',u,v+5,11)){
        b(u-5,v-3,10,8,'#482f36');b(u-4,v-2,8,6,'#ecce91');
        b(u-5,v-2,10,2,'#98442c');b(u-1,v-1,2,5,'#bd5f36')
      }
      if(j.cargo){
        b(u-3,v-6,3,4,'#8ee485');b(u,v-7,3,3,'#43b568');
        if(dressing)for(let i=0;i<4;i++){
          const r=(i*.25+t*.8)%1;
          b(u-9*r,v-6-Math.sin(r*Math.PI)*6,2,2,'#c9f991')
        }
      }
    }else if(j.sparedBy){
      pole(b,x-6,y,t,'#f7f5dc','#87d8ac')
    }else if(j.clinic){
      if(j.open&&dist(p,j)<3){
        const u=x+10;
        b(u-6,y-1,13,2,'#61332a');
        for(let i=-2;i<3;i++)b(u+2*i,y-4+Math.sin(i*3+t*8),2,4,i%2?'#ff9e28':'#fed366');
        b(u-5,y-8,11,6,'#34324b');b(u-6,y-9,13,2,'#59405a');b(u-4,y-9,9,1,'#9cfc9c');
        if(j.patient)for(let i=0;i<6;i++){
          const h=(t*11+i*3)%14;
          b(u+Math.sin(i+t*3)*3,y-10-h,2,2,i%2?'#c8f9dc':'#fffbe1')
        }
      }else{
        const u=x+(p.left?6:-6),v=y-6+Math.sin(t*6);
        b(u-5,v-4,11,10,'#512e28');b(u-4,v-3,9,8,'#d7af60');b(u-2,v,5,2,'#1d775d');b(u,v-2,1,6,'#1d775d');
        for(let i=0;i<5;i++)b(u+(i-2)*2,v-6-Math.cos(i+t*4),2,4,i%2?'#40b875':'#a7f472')
      }
    }else if(j.pardon){
      const opening=p.action==='私开囚锁',u=x+(opening?9:5)+Math.sin(t*7)*1.7,v=y-9+(opening?0:Math.cos(t*4)*2);
      b(u-3,v-3,7,7,'#243337');b(u-2,v-2,5,5,'#8cffd6');b(u-1,v-1,3,3,'#23433d');
      b(u+2,v-1,9,3,'#3d4133');b(u+2,v,9,1,'#edffbe');
      for(const i of [7,10])b(u+i,v,1,3,'#edffbe');
      if(opening)for(let i=0;i<4;i++){
        const r=(t*14+i*3)%9;
        b(u+10+Math.cos(i*3)*r,v-r*1.3,1,2,'#fff696')
      }
    }else if(j.repay){
      const q=w.person(j.repay),handing=p.action==='当面谢恩',side=handing&&q?(q.x*U<x?-1:1):p.left?-1:1;
      const xx=x+side*(handing?5+Math.min(6,j.wait):6),yy=y-(handing?6:4)+Math.sin(t*6);
      b(xx-5,yy-3,11,7,'#543246');b(xx-4,yy-2,9,5,'#be4353');b(xx-5,yy-2,11,2,'#ffca53');b(xx-1,yy-3,3,7,'#ffe186');
      for(const i of [-2,2]){
        b(xx+i-1,yy-6,3,4,'#40cfc3');b(xx+i,yy-7,1,4,'#ccffff')
      }
      if(handing)for(let i=0;i<3;i++)b(xx+Math.sin(i+t*3)*4,yy-7-(t*9+i*4)%11,2,2,'#ffe884')
    }else if(j.campaign){
      if(j.social==='下山劝和')pole(b,x-6,y,t,'#fff9da','#4db396');
      else{
        const xx=x+(j.defense?-8:8),c=j.defense?'#81ebdf':'#ffa663';
        b(xx-5,y-12,11,10,'#2f3143');b(xx-4,y-11,9,10,c);b(xx-2,y-1,5,2,c);
        b(xx-3,y-9,7,2,'#fff5c2');b(xx,y-10,1,8,'#fff5c2')
      }
    }else if(j.relief&&p.action==='开棚施粥'){
      const xx=x+8;
      b(xx-6,y,13,2,'#45343a');
      for(let i=-2;i<3;i++)b(xx+i*2,y-3+Math.cos(t*9+i),2,4,i%2?'#ff883f':'#ffcf55');
      b(xx-6,y-8,13,6,'#363443');b(xx-8,y-9,17,2,'#545b65');b(xx-5,y-9,11,1,'#fff1ae');
      b(xx+2,y-16+Math.cos(t*6),1,9,'#ae623e');b(xx+1,y-10,3,2,'#ffce87');
      for(let i=0;i<6;i++)b(xx+Math.sin(i+t*3)*4,y-10-(t*9+i*3)%17,2,3,'#fffde39a')
    }else if(j.front){
      const c=w.sect(p.team).color;
      if(j.front===p.uid){
        pole(b,x+(p.left?5:-8),y+1,t,c,'#fffbd3');
      }else if(j.cargo){
        const xx=x+(p.left?10:-10),yy=y+Math.sin(t*8);
        b(xx-6,yy-10,13,10,'#442938');b(xx-5,yy-9,11,8,'#ca893b');
        b(xx-6,yy-6,13,2,'#ffcf6b');b(xx-2,yy-10,3,10,'#6d3b26');
        b(xx+2,yy-15,1,8,'#613035');b(xx+3,yy-15,5,4,c);
        for(const i of [-4,4]){b(xx+i-2,yy,5,4,'#3f2634');b(xx+i,yy+1,1,2,'#ffde93')}
      }else{
        const xx=x+(p.left?-6:6);
        b(xx,y-18,1,18,'#5f3531');b(xx-1,y-21,3,5,'#bad2de');b(xx,y-23,1,6,'#fffcd3');
        b(xx-1,y-16,3,2,c);b(xx+1,y-14,2,4,c)
      }
    }else if(j.border){
      const sign=j.request?1:-1;
      if(j.cargo){
        const xx=x+sign*5;
        b(xx-5,y-7,11,7,'#6b2720');b(xx-4,y-6,9,5,'#c53e23');b(xx-5,y-7,11,2,'#ffcf74');b(xx,y-8,2,7,'#ffe391')
      }else{
        b(x+sign*6,y-15,2,15,'#483023');b(x+sign*6-1,y-16,4,4,'#57e2da');b(x+sign*6,y-17,2,4,'#e8ffdb')
      }
    }else if(j.smithUid){
      if(j.smithUid===p.uid){
        const swing=dist(p,j)<=2?Math.sin(t*9):0;
        for(let i=0;i<8;i++)b(x+4+i*.83,y-5-i*(.85+swing*.6),2,2,'#f1b86c');
        b(x+7,y-14-swing*5,9,5,'#24374a');b(x+8,y-13-swing*5,7,2,'#bde0f5')
      }else if(!j.wait){
        b(x-12,y-9,9,8,'#4e2d3c');b(x-11,y-8,7,6,'#b8402e');b(x-12,y-7,9,2,'#ffd66a')
      }
    }else if(j.studyScroll){
      if(j.wait&&dist(p,j)<2){
        b(x-10,y-3,21,3,'#642e21');b(x-9,y,2,4,'#77391f');b(x+7,y,2,4,'#77391f');
        b(x-8,y-7,17,5,'#ffe9b0');b(x-9,y-8,2,7,'#98452e');b(x+7,y-8,2,7,'#98452e');
        for(let i=-5;i<=5;i+=2)b(x+i,y-6,1,2,'#ac8154');
        if(j.scribe){
          const ax=x+4*Math.sin(t*5),ay=y-6+Math.cos(t*12);
          for(let i=0;i<8;i++)b(ax+i/2,ay-i,2,1,i<2?'#2a2533':'#b26230')
        }else{
          const f=Math.abs(Math.sin(t*2))*7;
          b(x,y-8,1,6,'#443654');b(x-f,y-9,f,6,'#fff6d5');b(x-f,y-9,f,1,'#ffdd79')
        }
        for(let i=0;i<5;i++)b(x-7+i*3,y-9-(i*5+t*6)%18,1,2,'#fff695')
      }else{
        b(x+5,y-12,5,12,'#e7c97e');b(x+4,y-13,7,2,'#a13c31');b(x+4,y-1,7,2,'#a13c31');b(x+5,y-8,5,2,'#f7f2b5')
      }
    }else if(j.restore){
      b(x+6,y-17,1,17,'#542f25');b(x+5,y-18,3,6,'#fa8725');b(x+6,y-18+Math.cos(t*13),1,5,'#ffe676')
    }else if(j.captive){
      if(j.jailed){
        for(let i=-2;i<=2;i++)b(x+i*5-1,y-18,2,20,'#938477');
        b(x-12,y-20,25,3,'#643532');b(x-12,y,25,3,'#62382c');b(x-2,y-9,5,5,'#ffbb5c');b(x,y-8,1,3,'#423031')
      }else{
        b(x-8,y-10,17,4,'#4f2825');b(x-7,y-9,15,2,'#c58e51');
        const h=w.person(j.keeper);
        if(h&&dist(p,h)<9){
          for(let i=0;i<=10;i++)b(x+(h.x*U-x)*i/10,y-7+(h.y*U-y)*i/10+Math.sin(i*.314)*3,2,1,i%2?'#3a212c':'#ffd488')
        }
      }
    }else if(j.talk){
      pole(b,x+(j.ask?-9:6),y,t,'#fff5ce','#53ad8c')
    }else if(j.gaoler||j.watch){
      const c=w.sect(p.team).color;
      b(x+7,y-23,1,23,'#77452d');b(x+6,y-26,3,6,'#dfecff');b(x+7,y-28,1,5,'#f8ffff');
      b(x+5,y-20,6,2,c);b(x+8,y-18,2,5+Math.sin(t*6),c)
    }else if(j.spy){
      if(j.spy==='gate'&&j.wait){
        for(let i=0;i<9;i++){
          const h=(t*13+i*3)%24;
          b(x-10+Math.sin(i+t*4)*3,y-h,4,4,i%2?'#2afacc':'#0f8489')
        }
      }else{
        b(x+6,y-10,5,7,'#583457');b(x+7,y-9,3,5,'#dfa3ff');b(x+8,y-8,1,3,'#7e2a73')
      }
    }else if(j.office){
      b(x-4,y-21,9,3,'#9f352d');b(x-2,y-22,5,3,'#ffcf65')
    }else if(j.rescue){
      b(x-7,y-9,5,5,'#38585b');b(x-6,y-8,3,3,'#a9ff9e');b(x-5,y-4,1,5,'#fdeeab');b(x-5,y,3,1,'#fdeeab')
    }else if(j.cargo||j.haul){
      const dx=x+(p.left?11:-11),dy=y-4+Math.sin(t*5);
      b(dx-7,dy-6,15,10,'#49222b');b(dx-6,dy-5,13,7,j.ransom?'#376e68':'#b7382b');
      b(dx-6,dy-3,13,1,'#fdaa4b');b(dx-1,dy-4,3,4,'#ffe580');
      for(const i of [-4,4]){b(dx+i-2,dy+2,5,4,'#45313a');b(dx+i,dy+3,1,2,'#ffda89')}
    }
  }
  function smoke(b,t){
    for(const v of w.springs)if(w.tenant(v)){
      const x=v.x*U,y=v.y*U+3;
      for(const [s,id] of [[-1,v.owner],[1,v.lease.team]]){
        const xx=x+s*11;
        b(xx,y-13,1,14,'#6c402f');
        b(xx+(s<0?-7:0),y-13,8,6,'#453023');
        b(xx+(s<0?-6:1),y-12,6,4,w.sect(id).color);
        b(xx,y-15,1,2,'#fff986')
      }
    }
    for(const a of w.chests||[]){
      const x=a.x*U,y=a.y*U;
      oval(g,x,y,11,3,'#16273488');
      if(!mapArt.draw(g,'宝箱',x,y+1,17)){
        b(x-8,y-11,17,12,'#351e27');b(x-7,y-10,15,10,'#b55a36');
        b(x-6,y-12,13,3,'#e2ac4a');b(x-7,y-8,15,2,'#f7c763');b(x-2,y-8,5,5,'#ffe7a0');b(x,y-7,1,3,'#673327');
        for(const dx of [-5,5])b(x+dx,y-11,1,11,'#ffcf60');
      }
      if(a.manuals.length){
        b(x+6,y-17,4,13,'#fff1cd');b(x+5,y-18,6,2,'#a14434');b(x+5,y-5,6,2,'#a14434')
      }
      for(let i=0;i<5;i++)b(x+Math.sin(i*2)*7,y-10-(t*9+i*5)%13,1,2,'#fff482')
    }
    for(const s of w.sects)if(s.breachUntil>w.time&&!s.ruin){
      for(let i=0;i<15;i++){
        const h=(t*12+i*7)%45;
        b(s.x*U-19+Math.sin(h*.24)*4+i%4,s.y*U+9-h,4,5,i%2?'#77ffe2bd':'#31cbadbd')
      }
    }
  }
  return {symbols,mark,verb,gathering,inScene,pose,heralds,actor,smoke}
})();

;
﻿'use strict';
// Read-only views. The route to a live actor always focuses the current world object.
function courtInfo(p){
  const j=p.job,rows=[];
  const cast=spellView.trace(p);
  if(cast)rows.push((cast.relic?'借宝 · ':'')+spells[cast.kind].name+(cast.heal?' · 援护 ':cast.counter?' · 克制 ':' → ')+cast.name);
  if(cast?.aid)rows.push(cast.aid.name+' · '+cast.aid.who);
  if(p.vines?.until>w.time)rows.push('灵藤缚足 · '+(p.vines.until-w.time)+' 刻后松开');
  if(p.ember)rows.push('流萤余焰 · 还将灼烧 '+p.ember.left+' 次');
  if(p.frostUntil>w.time)rows.push('寒汐缠身 · 移速降低');
  if(p.rock?.until>w.time)rows.push('镇岳护盾 · 剩余 '+Math.ceil(p.rock.hp));
  if(j?.torch||p.duty?.torch){
    const a=lightMap.site(p);if(a)rows.push(a.name+'　'+a.witnessName+'因'+a.kind+'许愿')
  }
  if(p.duty?.convoy&&!p.duty.market||p.duty?.guardFor||j?.rob||j?.recoverGoods||j?.haul?.stolenFrom)rows.push(convoyDescription(p));
  if(p.beast&&p.prowl)rows.push(hillMap.detail(p));
  if(w.injured(p))rows.push('负伤休养 · '+(p.duty?.clinic?'前往药棚求医':'气血恢复减缓'));
  if(j?.fair)rows.push(fairDetail(p));
  if(j?.clinic){
    const v=w.village(j.clinic),patient=w.person(j.patient);
    rows.push(v.name+' · '+(patient?'救治 '+patient.name:'伤员 '+w.villagers(v).filter(q=>w.injured(q)).length+' 人'));
    if(j.open)rows.push('药棚 · '+(j.cargo?'灵草 '+j.cargo.n+' 株':w.localRemedy(v)?'村中备有灵芝':'以灵藤引疗伤'))
  }
  if(j?.writ)rows.push((j.sealed?'持令前往囚舍':'回山门领令')+' · 放归'+(w.person(j.writ)?.name||'伤俘'));
  if(j?.letter&&j.letter.until>w.time)rows.push('止战书已呈 · '+(w.person(j.letter.runner)?.job?.writ===p.uid?'有人领令放归':'等候回音')+' · 余 '+Math.ceil((j.letter.until-w.time)/16)+' 年');
  if(j?.petition)rows.push('受'+(w.person(j.petition)?.name||'伤俘')+'所托，向'+j.name+'呈递止战书');
  if(j?.care)rows.push((j.cargo?'带着一株灵草':'回库取药')+' · 为俘虏'+(w.person(j.care)?.name||'故人')+'疗伤');
  if(j?.caredBy)rows.push('在押时得到'+(w.person(j.caredBy)?.name||'敌营医者')+'照料');
  if(j?.shieldMate)rows.push('为'+j.link+j.name+'挡剑 · '+(j.met?'护送出阵':'途中接应'));
  if(j?.sparedBy)rows.push((w.person(j.sparedBy)?.name||'故人')+'救我一命 · 返回'+j.name);
  if(j?.reunion)rows.push('曾蒙敌手搭救，此番相约说和');
  if(j?.pardon)rows.push('冒险营救 · '+(w.person(j.pardon)?.name||'已出狱')+(j.wait?'　开锁 '+j.wait+'/14':''));
  if(j?.repay)rows.push('携两份灵材 · 答谢'+(w.person(j.repay)?.name||'故人'));
  if(j?.campaign)rows.push(w.village(j.homeSide).name+'应援 · '+j.name+(j.arrived?' 已抵达':' 在途中'));
  if(j?.relief)rows.push('赈济 '+w.village(j.relief).name+' · 村中余粮 '+w.village(j.relief).food);
  if(j?.front){
    const lead=w.person(j.front),group=w.frontParty(lead);
    rows.push((lead?.name||'主将已离队')+' · 在队 '+group.length+' 人　目标 '+(j.spring!=null?'争夺灵脉':w.sect(j.foreign).name))
  }
  if(j?.border)rows.push('与'+w.sect(j.foreign).name+'商谈灵脉使用权');
  if(j?.studyScroll)rows.push(j.name+' · '+(j.scribe?'抄录':'研习')+'《'+w.studyName(p)+'》'+
    (j.wait?'　'+j.wait+'/'+w.studyTicks(w.sect(j.studyScroll))+' 刻':'　前往书案'));
  if(j?.restore)rows.push('前往'+w.sect(j.restore).name+'遗址重立祖庭');
  if(p.remnant&&w.sect(p.remnant.sect)?.ruin)rows.push('出身'+w.sect(p.remnant.sect).name+' · 山门已破');
  if(j?.captive){
    const keeper=w.person(j.keeper);
    rows.push(j.jailed?'关押于'+w.sect(j.by).name+' · 已关押 '+Math.floor((w.time-j.jailed)/16)+' 年':
      (keeper?.name||'押解者')+'正押往'+w.sect(j.by).name)
  }
  if(j?.gaoler||j?.ransom||j?.rescue){
    const captive=w.person(j.gaoler||j.ransom||j.rescue);
    if(captive)rows.push((j.gaoler?'押送':j.ransom?'赎回':'营救')+' · '+captive.name)
  }
  if(j?.talk)rows.push('与'+w.sect(j.foreign).name+'议和 · '+(w.person(j.talk)?.name||'等待来使'));
  if(j?.office)rows.push('争任'+officeNames[j.office]+' · 对手'+(w.person(j.opponent)?.name||'已离开'));
  if(j?.haul)rows.push('护送'+j.haul.name+' · '+chestContents(j.haul));
  if(j?.cargo)rows.push('随身押运 '+j.cargo.n+supplies[j.cargo.key]);
  if(p.mole&&p.mole.home===p.team&&p.mole.until>w.year)rows.push('为'+w.sect(p.mole.patron).name+'潜伏至'+p.mole.until+'年');
  if(p.duty?.thank)rows.push(p.duty.returning?'未能送达 · 退礼还粮':'携两份干粮答谢'+(w.person(p.duty.thank)?.name||'故人'));
  if(p.meal?.until>w.time)rows.push(p.meal.name+'赠的干粮 · 气血不高于 62 或灵息耗尽时食用，恢复 18 气血和 1 灵息');
  if(p.benefactorName)rows.push('救命恩人 · '+p.benefactorName);
  if(p.service)rows.push('宗门功绩 '+p.service);
  if(p.surrendered)rows.push('曾为'+w.sect(p.surrendered).name+'门人，战后归降');
  return rows.length?'<p class="intent">'+rows.join('<br>')+'</p>':''
}
function followCourt(p,lead,extra=''){
  const entry=btn('<span><b>'+lead+'</b> '+p.name+'</span><small>'+(extra||p.action)+' ›</small>',()=>{
    if(!w.person(p.uid))return;
    center(p);scale=Math.max(scale,8);inspect(p);following=followAccess.enabled;details()
  },'row courtTrack');
  entry.dataset.actor=p.uid;return entry
}
function officeRows(s){
  for(const key of officeKeys){
    const p=w.officer(s,key);
    if(p)followCourt(p,officeNames[key],(w.camp(p)||'未结派')+' · '+p.action)
  }
}
const courtTabs={
  战局:['追赃','截回失镖','夺回货物','点兵','结阵出征','阵前补给','生擒','议和','城下之盟','遣使求和','吞并','复宗','求借灵脉','共用灵脉','借脉受拒','争脉开战','争脉得胜'],
  战俘:['生擒','押入囚舍','救出','赎回','换俘','越狱','亲友驰援','囚中送药','递书请和','和书获准','和书放归','领令放人','战后放归','放行令作废','阵前留命','拦剑救人','护送出阵','旧恩罢兵','夜探囚舍','私放战俘','劫囚败露','劝降','山门破囚','和议放归','放归','脱逃'],
  和约:['遣使求和','议和','城下之盟','纳入附庸','岁贡启程','岁贡入库','返库','欠贡','解贡结盟','毁约再战'],
  职司:['长老受任','争印','守印','易印','副掌继位','长老授业','修补山防'],
  遗库:['山门遗库','遗落货箱','收取遗箱','遗物入库','收录功法','研读遗卷','著书传法','召集遗众','分家复宗','复宗'],
  内应:['密约','潜伏内应','里应外合','识破内应']
};
const courtText={
  战局:'门人随宗旗出征，粮车可在前线补充气血与灵息。白幡使者负责议和。缺灵脉的宗门会携礼划界，双旗表示两宗共用。旧怨会让谈判更难。',
  战俘:'俘虏会被押往囚舍。亲友可以营救，原宗也能派人携物赎回。议和时双方优先换俘。弟子也会取灵草救治敌俘，伤俘可托人递止战书，送达后八年内议和有机会减轻贡约。战后仍有有效止战书，门人可去山门盖印，持令到囚舍放人。内应和故交也可能私下开锁。阵前亲友也会替人挡剑，护送伤者撤离。被人撞见会留下把柄。',
  和约:'附庸从宗库取货，送达才计入岁贡。三次交付可转为盟友，连续欠贡三次可能再战。',
  职司:'争印要双方到场。副掌门接班，护山长老守阵，传功长老提升授业所得，外务长老优先出使。',
  遗库:'门人会在书案抄录和研读功法。山门失守后，藏本随遗箱落地。护送者带回宗库，门人才可研习其中的术法。旧弟子还能返乡复宗。',
  内应:'失势或心怀不满的门人会与敌宗接头。青烟升起表示护阵被破。护山长老和掌门若当场识破，便握有通敌把柄。'
};
function courtBook(tab='战局',local=null,state={}){
  if(mode!=='court'){
    show('court','宗门风云');
    panel.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:170,easing:'ease-out'})
  }else body.replaceChildren();
  info('<div class="pages" id="courtTabs"></div>');
  const tabs=$('#courtTabs');
  for(const key of Object.keys(courtTabs))tabs.appendChild(btn(key,()=>{
    if(tab===key)return;
    state[tab]=body.scrollTop;courtBook(key,local,state)
  },key===tab?'primary':''));
  const areas=w.sects.filter(s=>!s.ruin&&(!local||s===local));
  const actors=w.people.filter(p=>!local||[p.team,p.job?.foreign,p.job?.from,p.job?.by,p.job?.restore,p.job?.reclaim,p.mole?.patron].includes(local.id));
  if(local)btn(local.name+' · 查看天下诸宗',()=>courtBook(tab));
  info('<div class="era"><small>天下累计 · 灵历 '+w.year+' 年</small><div class="lifeStats">'+
    courtTabs[tab].map(k=>'<small>'+k+' <b>'+(w.records[k]||0)+'</b></small>').join('')+'</div><p>'+courtText[tab]+'</p></div>');
  let lines=0;
  const follow=(p,title,extra)=>{lines++;return followCourt(p,title,extra)};
  const inArea=c=>!local||[c.from,c.to].includes(local.id);
  if(tab==='战局'){
    const active=actors.filter(p=>courtMap.mark(p)&&!p.job.homeward&&
      (!p.job.front||p.job.cargo||p.job.front===p.uid));
    if(active.length)info('<h3>正在行动 · 点选跟随</h3>');
    for(const p of active.sort((p,q)=>Number(!!p.job.jailed)-Number(!!q.job.jailed)))
      follow(p,affiliation(p),p.job.front===p.uid?p.action+' · '+w.frontParty(p).length+' 人':p.action);
    for(const v of w.springs)if(w.tenant(v)&&(!local||w.access(v,local.id))){
      lines++;
      btn('<span>'+w.sect(v.owner).name+' · '+w.sect(v.lease.team).name+'</span><small>共脉至 '+v.lease.until+' 年 ›</small>',()=>{
        center(v);scale=Math.max(scale,8);inspect(v)
      },'row')
    }
    for(const s of areas){
      for(const key of Object.keys(s.injuries||{})){
        const t=w.sect(+key),amount=w.resentment(s,t);
        if(!amount||!t||t.ruin||(!local&&amount<3))continue;
        lines++;info('<small>'+s.name+'与'+t.name+' · 积怨 '+amount+'　'+s.injuries[key].cause+'</small>')
      }
      const foes=w.sects.filter(t=>w.relation(s.id,t.id)==='交战'&&(local||s.id<t.id));
      for(const t of foes){
        lines++;
        const m=w.appeal(s,t);
        if(m)info('<small>'+w.person(m.healer).name+'已带回'+w.person(m.debtor).name+'的止战书，有效期还剩 '+Math.ceil((m.until-w.time)/16)+' 年。</small>');
        btn('<span>'+s.name+' ⚔ '+t.name+'</span><small>山防 '+Math.ceil(s.fort)+' / '+Math.ceil(t.fort)+' ›</small>',()=>{
          const target=s.fort<t.fort?s:t;center(target);inspect(target)
        },'row')
      }
    }
  }
  if(tab==='战俘'){
    for(const p of actors){
      const j=p.job;
      if(j?.captive)follow(p,w.sect(j.from).name,(j.jailed?'关押于':'押往')+w.sect(j.by).name);
      if(j?.gaoler||j?.ransom||j?.rescue||j?.pardon||j?.writ||j?.petition||j?.care||j?.shieldMate||j?.sparedBy||j?.homeward)follow(p,affiliation(p))
    }
  }
  if(tab==='和约'){
    for(const c of (w.accords||[]).filter(inArea)){
      const s=w.sect(c.from),t=w.sect(c.to);lines++;
      info('<h3>'+s.name+' · '+t.name+'</h3><small>'+c.since+' 至 '+c.until+' 年　'+(c.tribute?
        s.name+'纳贡 '+c.paid+'/3　欠贡 '+c.arrears+' 次':'互不攻伐')+'</small>');
      for(const p of actors.filter(p=>p.job?.levy===c.id))follow(p,'贡使',p.job.cargo?p.action+' '+p.job.cargo.n+supplies[p.job.cargo.key]:p.action)
    }
    for(const p of actors)if(p.job?.talk||p.job?.returnCargo)follow(p,affiliation(p))
  }
  if(tab==='职司'){
    for(const p of actors)if(p.job?.office)follow(p,officeNames[p.job.office],p.action);
    for(const s of areas){
      lines++;info('<h3>'+s.name+'</h3>');
      const chief=w.person(s.chief);if(chief)follow(chief,'掌门');
      const medic=w.person(s.alchemist);if(medic)follow(medic,'丹师');
      officeRows(s)
    }
  }
  if(tab==='遗库'){
    for(const a of w.chests||[])if(!local||a.home===local.id||a.claim===local.id){
      lines++;btn(a.name+'<small>'+chestContents(a)+' ›</small>',()=>inspectChest(a),'row')
    }
    for(const p of actors)if(p.job?.haul||p.job?.cache||p.job?.restore||p.job?.reclaim||p.job?.studyScroll)
      follow(p,affiliation(p),p.job?.studyScroll?p.action+' · '+w.studyName(p):p.action);
    for(const s of areas)if(s.library?.length||s.copies){
      lines++;info('<h3>'+s.name+' · '+(s.stage?'藏书阁':'旧书案')+'</h3>');
      const titles=(s.library||[]).filter(k=>!s.copies?.[k]);
      if(titles.length)info('<small>'+titles.map(k=>'《'+books[k].name+'》').join(' ')+'</small>');
      for(const v of Object.values(s.copies||{})){
        btn(w.volumeTitle(v)+'<small>'+(soulView.folioNames(v)||volumeEffect(v))+'</small>',()=>{
          const row=w.volumeList().find(row=>row.v.id===v.id);
          if(row)volumePage(v,row.owners)
        },'volumeRow').dataset.shelf=v.id
      }
    }
  }
  if(tab==='内应'){
    for(const p of actors)if(p.job?.spy||p.mole||p.proof?.scheme==='暗通外宗')follow(p,affiliation(p),
      p.job?.spy?p.action:p.mole?'潜伏 · '+w.sect(p.mole.patron).name:'持有通敌证据')
  }
  if(!lines)info('<p>此刻暂无相关行动。关闭山海志后时间继续流动。</p>');
  const recent=(w.courtLog||[]).filter(e=>courtTabs[tab].includes(e.kind)&&(!local||e.team===local.id||e.other===local.id));
  if(recent.length)info('<h3>近况</h3>');
  for(const e of recent.slice(0,10))btn('<b>'+e.year+'年</b>'+e.msg,()=>locate(e),'row');
  if(local)btn('返回'+local.name,()=>inspect(local));
  btn('返回山海志',journal);
  body.scrollTop=state[tab]||0
}
function chestContents(a){
  const titles=a.manuals.map(k=>'《'+(a.copies?.[k]?w.volumeTitle(a.copies[k]):books[k].name)+'》');
  const relics=(a.relics||[]).map(item=>w.relicName(item)+'·'+w.artName(item.sigil.kind));
  return [...Object.entries(a.stock).map(([k,n])=>n+supplies[k]),...titles,...relics].join('、')
}
function inspectChest(a){
  center(a);scale=8;show('chest',a.name);
  info('<p>'+chestContents(a)+'</p><small>遗留至灵历 '+(Math.floor(a.expires/16)+1)+' 年</small>');
  const group=w.people.filter(p=>p.job?.cache===a.id);
  for(const p of group)followCourt(p,affiliation(p),p.action+' · 相距 '+Math.round(dist(p,a))+' 格');
  if(!group.length)info('<p>附近暂无门人前来拾取。</p>');
  btn('查看遗库',()=>courtBook('遗库'));btn('在地图上观察',close)
}

;
'use strict';
// Coordinates are in the same logical pixels as the figures. All timing is
// visual, with no new combat callbacks or simulation rolls.
const immortalFX=(()=>{
  const tau=Math.PI*2,ivory='#fffbd7',cyan='#70fffc',violet='#d1a9ff',gold='#ffcf59';
  const color=r=>r===20?gold:r===19?violet:cyan;
  const clamp01=n=>Math.max(0,Math.min(1,n));
  function arc(c,x,y,w,h,ink,size=.65,start=0,end=tau){
    c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.strokeStyle=ink;c.lineWidth=size;c.stroke()
  }
  function gem(c,x,y,r,ink){
    c.fillStyle=ink;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.66,y);
    c.lineTo(x,y+r);c.lineTo(x-r*.66,y);c.closePath();c.fill()
  }
  function glow(c,x,y,r,ink){
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,ink+'aa');light.addColorStop(.54,ink+'42');light.addColorStop(1,ink+'00');
    c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function sigil(c,x,y,rank,t){
    const ink=color(rank),r=13+2*(rank-18)+Math.sin(t*4)*3;
    arc(c,x,y,r,4,ink,.7);
    const count=rank===20?8:rank===19?6:4;
    for(let i=0;i<count;i++){
      const a=i*tau/count+t*2.5,dx=Math.cos(a),dy=Math.sin(a);
      arc(c,x,y,r+2,5.5,i%2?ink:ivory,.8,a,a+tau/count*.65);
      gem(c,x+dx*(r+2),y+dy*5.5,1.7,ink);
      if(rank===19&&i%2===0){
        c.save();c.translate(x+r*dx,y-12+dy*6);c.rotate(.35*dx);
        gem(c,0,0,4.8,'#643fab');gem(c,0,0,3.6,ivory);
        c.fillStyle=violet;c.fillRect(-2.8,2,5.6,1);c.fillRect(-.5,3,1,2);c.restore()
      }
    }
    if(rank===20){
      for(let i=0;i<10;i++){
        const a=i*tau/10+t*.65;
        arc(c,x,y-12,15,15,i%2?gold:ivory,1.2,a,a+.35);
        gem(c,x+17*Math.cos(a),y-12+17*Math.sin(a),i%2?1:2,gold)
      }
    }
  }
  function stream(c,sx,sy,x,y,t,ink){
    const dx=x-sx,dy=y-sy,h=Math.min(16,Math.hypot(dx,dy)*.28);
    if(h<1)return;
    const head=clamp01(t*3.1),tail=clamp01(t*2.2-.5);
    c.save();
    for(let i=0;i<16;i++){
      const k=i/15,u=tail+(head-tail)*k;
      const xx=sx+dx*u,yy=sy+dy*u-4*h*u*(1-u);
      c.fillStyle=i>12?ivory:ink;c.globalAlpha=k*.84*clamp01((.72-t)*5);
      c.fillRect(xx-k,yy-k,1+1.6*k,1+1.6*k)
    }
    c.restore()
  }
  function dome(c,x,y,t,broken){
    const r=11+6*Math.sin(t*2.8),dy=y+8;
    c.save();
    const body=c.createLinearGradient(x,dy-2*r,x,dy);
    body.addColorStop(0,'#88fffe97');body.addColorStop(.55,'#30a7df18');body.addColorStop(1,'#2ee8ec76');
    c.beginPath();c.ellipse(x,dy,r,1.48*r,0,Math.PI,tau);c.fillStyle=body;c.fill();
    arc(c,x,dy,r,1.48*r,cyan,1.1,Math.PI,tau);
    arc(c,x,dy,r+2,1.52*r,ivory,.5,Math.PI+.25,tau-.25);
    arc(c,x,dy,r,4,cyan,1.2);
    for(const d of [-1,1]){
      c.save();c.translate(x,dy-r*1.48);c.scale(d,1);
      c.strokeStyle=ivory;c.lineWidth=1.3;c.beginPath();c.moveTo(0,1);c.lineTo(6,-1);
      c.lineTo(11,-7);c.moveTo(8,-3);c.lineTo(8,-6);c.moveTo(6,-1);c.lineTo(13,-2);c.stroke();
      c.restore()
    }
    gem(c,x,dy-r*1.48,4,ivory);gem(c,x,dy-r*1.48,2.6,'#18aebc');
    for(let i=0;i<8;i++){
      const a=i*tau/8+t*2;
      gem(c,x+(r-1)*Math.cos(a),dy-6+Math.sin(a)*5,1.6,cyan)
    }
    if(broken){
      c.lineWidth=.85;c.strokeStyle='#fbffff';c.beginPath();
      c.moveTo(x-3,dy-r*1.48);c.lineTo(x+4,dy-16);c.lineTo(x-4,dy-12);c.lineTo(x+2,dy-1);c.stroke()
    }
    c.restore()
  }
  function rend(c,x,y,t,broken){
    const sweep=clamp01((t-.2)*3.8);
    c.save();c.translate(x,y);c.rotate(-.28);
    for(let j=-1;j<=1;j++){
      c.save();c.translate(j*6,j*2);
      const h=19*sweep;
      c.beginPath();c.moveTo(12,-19);c.quadraticCurveTo(-6,-6,-h,h*.67);
      c.quadraticCurveTo(-2,.2,12,-19);
      c.fillStyle='#8c66ecb3';c.fill();c.strokeStyle=ivory;c.lineWidth=.9;c.stroke();
      gem(c,-h,h*.67,2,ivory);c.restore()
    }
    for(let i=0;i<(broken?18:9);i++){
      const a=i*2.4,r=(i%5+4)*t*4;
      gem(c,r*Math.cos(a),r*Math.sin(a)*.68,1+i%3*.7,broken&&i%2?cyan:gold)
    }
    c.restore()
  }
  // Hand-drawn seal, independent of the platform's available Chinese fonts.
  const glyph=['0001000','1111111','0100010','1111111','1001001','0111110','0101010','0101010','0001000'];
  function seal(c,x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    c.fillStyle='#681627';c.fillRect(-7,-7,14,14);
    c.strokeStyle=gold;c.lineWidth=1;c.strokeRect(-7,-7,14,14);
    c.fillStyle='#c83c26';c.fillRect(-5.7,-5.7,11.4,11.4);
    c.fillStyle=ivory;
    for(let j=0;j<9;j++)for(let i=0;i<7;i++)if(glyph[j][i]==='1')c.fillRect(i-3.5,j-4.5,1.05,1.05);
    c.restore()
  }
  function descend(c,x,y,t){
    const drop=clamp01(t*2.3),dy=y-23+21*drop*drop;
    const light=c.createLinearGradient(x,y-38,x,y+7);
    light.addColorStop(0,'#ffd46100');light.addColorStop(1,'#ffaf3499');
    c.fillStyle=light;c.fillRect(x-10,y-38,20,45);
    for(const d of [-1,1])for(let k=0;k<3;k++)c.fillRect(x+d*(8+3*k),y-36,1,38);
    glow(c,x,dy,21,gold);seal(c,x,dy,1.1);
    if(t>.38)for(let i=0;i<2;i++)arc(c,x,y+9,6+35*(t-.38)+i*4,3+5*t,i?gold:ivory,1)
  }
  function paint(c,b,a,sx,sy,x,y,t,ordinary){
    const rank=a.realm,ink=color(rank);
    c.save();c.lineJoin='round';
    c.globalAlpha*=Math.min(1,t*10+.2,(1-t)*6);
    if(a.echo){descend(c,x,y,t);c.restore();return}
    sigil(c,sx,sy+9,rank,t);
    if(!a.heal)stream(c,sx,sy,x,y,t,ink);
    for(const v of a.targets||[])stream(c,x,y,v.x*U,v.y*U-7,t*.92,ink);
    if(a.power===18)dome(c,x,y,t,a.broken);
    else if(t>.18){
      glow(c,x,y,18,ink);
      if(a.power===19)rend(c,x,y,t,a.broken);
      else{
        c.save();c.globalAlpha*=.82;
        ordinary(c,b,a.power,x,y,(t-.18)/.82);
        c.restore()
      }
      if(a.seal)seal(c,x,y-20+Math.sin(t*5)*2,.72)
    }
    c.restore()
  }
  return {paint,seal,color}
})();

;
﻿'use strict';
// All coordinates use the same pixel grid as figures, even when zooming mid-cast.
const spellView=(()=>{
  const colors={金:['#fff67e','#ec8821'],木:['#cbff8e','#189658'],水:['#baf8ff','#338be6'],火:['#ffe276','#ed4626'],土:['#ffcd84','#904636']};
  const pins={金:'blades',木:'leaf',水:'gem',火:'flame',土:'shield'};
  function trace(p){
    if(p.spellTrace?.until>w.time&&!p.job?.captive&&p.hp>0&&(p.spellTrace.power||p.spellTrace.branch||['斗法','寻仇','降妖','灵藤疗伤','结阵护城','军前护阵'].includes(p.action)))return p.spellTrace
  }
  function sign(p){
    const a=trace(p);
    return a?.heal?'heart':pins[a?.kind]
  }
  function status(p,x,y,b,t,compact=false){
    if(compact){
      const ink=w.stoned(p)?'#c5bdda':p.frostUntil>w.time?'#97f5ff':p.vines?.until>w.time?'#a0ee88':
        p.ember?'#ff7847':p.decree?'#ffc665':p.wardUntil>w.time?'#7fe7ff':p.exposedUntil>w.time?'#ff956b':
        p.featherUntil>w.time?'#ffe785':p.vortex?.until>=w.time?'#d497ff':p.rock?.until>w.time?'#db9353':null;
      if(ink){g.fillStyle=ink;g.fillRect(x-3,y,6,.6)}
      return
    }
    if(p.decree)immortalFX.seal(g,x,y-25,.57);
    if(p.featherUntil>w.time){
      for(const d of [-1,1])for(let i=0;i<5;i++){
        const y0=y-7-i*2+Math.round(Math.sin(t*5+i));
        b(x+d*(5+i),y0,2,3,i%2?'#ff794a':'#ffe785')
      }
    }
    if(p.vortex?.until>=w.time){
      for(let i=0;i<12;i++){
        const f=t*5+i*Math.PI/6;
        b(x+9*Math.sin(f),y+4*Math.cos(f),2,1,i%2?'#d497ff':'#fff1ff')
      }
    }
    if(w.stoned(p)){
      for(let i=-3;i<=3;i++)b(x+i*2,y-11+Math.abs(i)*2,2,11-2*Math.abs(i),i%2?'#84799b':'#afa7bb')
    }
    if(p.wardUntil>w.time){
      for(let i=0;i<18;i++){
        const f=t+i*Math.PI/9;
        b(x+Math.cos(f)*10,y-7+Math.sin(f)*11,2,2,i%3?'#6de5ff':'#eafffa')
      }
    }
    if(p.exposedUntil>w.time)for(const d of [-1,1])for(let i=0;i<5;i++)b(x+d*(i-2),y-22+i,2,2,'#ff956b');
    if(p.vines?.until>w.time){
      for(let j=0;j<2;j++)for(let i=-7;i<=7;i++){
        const yy=y-2-j*4+Math.sin(i*.45+t*3+j*3)*2;
        b(x+i,yy,1,3,'#286339');b(x+i,yy,1,1,'#bdf976');
        if(i%6===0)b(x+i,yy-1,2,2,'#75db69')
      }
    }
    if(p.ember){
      for(let i=0;i<6;i++){
        const h=(t*14+i*3)%18,xx=x+Math.sin(h*.31+i*4)*6;
        b(xx-1,y-h,3,4,'#e95326');b(xx,y-h,1,3,'#ffda68')
      }
    }
    if(p.frostUntil>w.time){
      oval(g,x,y,9,3,'#6edbffac');
      for(let i=-2;i<=2;i++){
        const h=3+Math.round(Math.cos(i+t*6));
        b(x+i*4,y-h+2,2,h,'#6fbdec');b(x+i*4,y-h,1,h,'#edffff')
      }
    }
    if(p.rock?.until>w.time){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+t*3,xx=x+Math.sin(a)*9,yy=y-7+Math.cos(a)*5;
        b(xx-2,yy-2,4,6,'#613b33');b(xx-2,yy-3,4,5,'#db9353');b(xx-1,yy-3,3,2,'#ffda90')
      }
    }
  }
  // World and arena use the same silhouettes. All positions are relative to
  // the actual point of impact, so a displaced target can leave the effect.
  function power(ctx,b,n,x,y,t){
    ctx.save();ctx.globalAlpha*=Math.min(1,(1-t)*4);
    const dot=(dx,dy,c,r=1)=>b(x+Math.round(dx)-r,y+Math.round(dy)-r,2*r+1,2*r+1,c);
    const bright='#fff4c2',gold='#ffca66',blue='#98efff',flame='#ff8052';
    if(n===9){
      for(let k=-2;k<=2;k++){
        ctx.beginPath();ctx.moveTo(x+k*10,y-37);
        for(let j=0;j<7;j++)ctx.lineTo(x+k*(9-j)+Math.sin(7*t+j*4+k)*4,y-33+j*5);
        ctx.strokeStyle=k%2?blue:bright;ctx.lineWidth=k?1:2;ctx.stroke()
      }
    }else if(n===11||n===13){
      for(const d of [-1,1,0]){
        const rise=n===11?Math.max(0,1-t*2)*22:0;
        const h=n===11?16:Math.min(15,t*38),base=n===11?-2:6;
        for(let k=0;k<h;k++){
          const r=Math.round((h-k)*.43),xx=x+d*8,yy=y+base-k-rise+Math.abs(d)*3;
          b(xx-r,yy,2*r+1,1,k>h-4?bright:'#755d87');b(xx-r,yy,r,1,k>h-4?bright:'#b295be')
        }
      }
    }else if(n===19){
      for(let k=-1;k<=1;k++)for(let j=0;j<20;j++)dot(k*6+11-j,8-j*1.5+Math.sin(j*.24)*3,j%4?gold:bright,j%2)
    }else if(n===12||n===15||n===16){
      for(let k=-2;k<=2;k++)for(let i=0;i<12;i++){
        const h=(i*2+32*t+Math.abs(k)*5)%22;
        dot(k*(n===16?3+h/4:4)+Math.sin(t*6+h*.32)*2,6-h,n===15?(i%2?'#bd79ff':'#7a45de'):i%2?flame:gold,h<11?2:1)
      }
    }else{
      const tint=n===17?'#d696ff':n===14?'#87ffbb':n===7?gold:blue;
      for(let i=0;i<42;i++){
        const f=i*.32+t*7,r=n===17?4+21*(1-t)*i/42:n===8?6+i/4:10+7*t;
        const dy=n===8?6-i*.62+Math.sin(f)*4:Math.sin(f)*r*(n===17?.67:1);
        dot(Math.cos(f)*r,dy,i%4?tint:bright,i%3?0:1)
      }
      if(n===17)oval(ctx,x,y,5,4,'#24163f')
    }
    ctx.restore()
  }
  function cast(b,a,compact=false){
    if(a.t>=.87)return;
    const progress=Math.min(1,.08+a.t/.39),out=Math.max(0,(a.t-.36)/.51);
    const startX=a.fromX*U,startY=a.fromY*U-7,endX=a.x*U,endY=a.y*U-7;
    if(compact){
      // Retain the launch, direction and impact without filling the crowd
      // with a separate particle system for every simultaneous cast.
      const core=colors[a.kind]?.[0]||'#fff2af';
      g.save();g.globalAlpha*=.8*(1-out);g.strokeStyle=core;g.lineWidth=.55;
      g.beginPath();
      if(progress<1){
        const bend=a.kind==='火'?16:a.kind==='水'?5:9;
        for(let i=0;i<=5;i++){
          const n=Math.max(0,progress-(5-i)*.045);
          g.lineTo(startX+(endX-startX)*n,startY+(endY-startY)*n-bend*4*n*(1-n))
        }
        g.lineCap='round'
      }else g.ellipse(endX,endY+7,3+out*6,1+out*2,0,0,Math.PI*2);
      g.stroke();g.restore();return
    }
    if(a.realm>=18&&(a.power||a.echo)){
      immortalFX.paint(g,b,a,startX,startY,endX,endY,reduceMotion.matches?.53:a.t/.87,power);return
    }
    if(a.power){power(g,b,a.power,endX,endY,a.t/.87);return}
    const dx=endX-startX,dy=endY-startY,k=a.kind,[core,rim]=colors[k];
    const bend=k==='火'?16:k==='水'?5:9;
    g.save();g.globalAlpha=Math.min(1,(1-out)*1.65);
    const piece=(x,y,c,r=1)=>b(x-r,y-r,r*2+1,r*2+1,c);
    const point=(n,offset=0)=>[startX+dx*n,startY+dy*n-(bend+offset)*4*n*(1-n)];
    if(progress<1){
      for(let i=10;i>=0;i--){
        const n=progress-i*.045;if(n<0)continue;
        const [x,y]=point(n);
        piece(x,y,rim,i<6?2:1);piece(x,y,core,i<5?1:0);
        if(k==='金'||k==='水')for(const s of [-1,1]){
          const [a,b]=point(n,s*5);piece(a,b,i%3?core:'#fff',0)
        }
        if(k==='木'||k==='火')piece(x+3*Math.sin(i),y+3*Math.cos(i),i%2?core:rim,0)
      }
      const [x,y]=point(progress);
      if(k==='金'){
        g.save();g.translate(x,y);g.rotate(Math.atan2(dy-bend*4*(1-2*progress),dx));
        b(-6,-1,12,3,rim);b(-5,-1,10,2,core);b(-5,0,12,1,'#fff');b(-4,-3,1,7,rim);g.restore()
      }else{
        piece(x,y,rim,3);piece(x,y,core,2);piece(x,y,'#fff')
      }
    }
    if(out>0){
      if(a.heal){
        for(let i=0;i<4;i++){
          const x=endX+Math.sin(i*2)*8,y=endY+6-out*18-i*2;
          b(x-2,y-1,5,2,core);b(x,y-3,1,6,core)
        }
      }else if(k==='火'){
        for(let i=-3;i<=3;i++){
          const h=(1-out)*(11+5*Math.cos(out*16+i));
          b(endX+i*3,endY+5-h,3,h,rim);b(endX+i*3,endY+5-h*.7,2,h*.7,core)
        }
      }else{
        for(let i=0;i<12;i++){
          const theta=i*Math.PI/6,rad=3+out*(a.counter?19:13);
          const x=endX+Math.cos(theta)*rad,y=endY+Math.sin(theta)*rad*(k==='土'?.4:.85);
          piece(x,y,rim,1);piece(x,y,core,0);
          if(k==='水'||k==='木')b(x,y-3,1,3,core);
          if(k==='金'&&i%3===1)b(x-2,y,6,1,'#fff')
        }
      }
      if(a.counter)for(let i=-10;i<=10;i++){
        const step=out*18;
        b(endX+i,endY+i-step+8,2,1,'#fff8bb');b(endX-i,endY+i-step+8,1,2,'#fff8bb')
      }
    }
    g.restore()
  }
  // Draw the paused cast from its actual launch and impact positions. The
  // world stays frozen and no extra combat action is created for the camera.
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function highlight(b,a){
    const sx=a.fromX*U,sy=a.fromY*U,tx=a.x*U,ty=a.y*U;
    const t=reduceMotion.matches?.53:.53+.15*Math.sin(performance.now()/470);
    if(a.realm>=18){
      const pair=w.exchangeFor(a);
      if(pair&&pair[1].realm>=18&&pair[1]!==a){
        const response=pair[1];
        immortalFX.paint(g,b,response,tx,ty-7,tx,ty-7,t,power)
      }
      immortalFX.paint(g,b,a,sx,sy-7,tx,ty-7,t,power);return
    }
    g.save();
    g.lineWidth=.65;g.strokeStyle='#fff0ac';g.beginPath();
    g.ellipse(sx,sy,8,3,0,0,Math.PI*2);g.stroke();
    if(!a.heal){
      const y=Math.min(ty,sy)-16;
      g.setLineDash([1,1.3]);g.beginPath();g.moveTo(sx,sy-7);
      g.quadraticCurveTo((sx+tx)/2,y,tx,ty-7);g.stroke()
    }
    g.translate(tx,ty-7);g.scale(.64,.64);g.setLineDash([]);g.globalAlpha=.84;
    power(g,b,a.power,0,0,t);g.restore()
  }
  return {sign,trace,status,cast,power,highlight}
})();


;
﻿'use strict';
// Map presentation reads live duties. Screen-space markers do not enter saves.
const mapLife=(()=>{
 const glyph={
  ...courtMap.symbols,
  rain:['#91e6ff','000111100/001222210/011222211/122222221/011111110/000000000/010010010/010010010/100100100'],
  wisp:['#68eee8','000010000/000011000/000111100/001121010/101221010/112122011/011222110/001121100/000111000'],
  roots:['#ffce82','010020010/011020110/001222100/000121000/000020000/001222100/011121110/110010011/001010100'],
  broken:['#ff6692','000000000/011001110/122101111/111011111/111101111/011100110/001101100/000010000/000000000'],
  flame:['#ff7243','000010000/000110000/001111010/011111110/111121111/111222111/011222110/001121100/000111000'],
  gem:['#52e4ff','000010000/000121000/001222100/011212110/111111111/011121110/001121100/000111000/000010000'],
  mask:['#ff5487','100000001/110000011/011111110/112111211/112212211/011111110/001212100/001111100/000010000'],
  letter:['#ffc87c','000000000/111111111/121222121/122121221/122111221/122121221/121222121/111111111/000000000'],
  thunder:['#f9dd61','000011110/000112100/001121000/011210000/111111110/000012100/000121000/001110000/011000000'],
  shrine:['#ffad66','000010000/001111100/011222110/111111111/010121010/010111010/010010010/111111111/222222222'],
  shield:['#69ffe2','000010000/011121110/112121211/101121101/100121001/010111010/011010110/001111100/000111000'],
  lantern:['#ff954d','000010000/001111100/011222110/112121211/112121211/011222110/001111100/000010000/000111000'],
  ferry:['#8be6ff','000010000/000112000/001112100/011112110/000010000/122222221/011111110/000000000/110011001'],
  hammer:['#f6cd8c','000011000/000112100/000012210/000101121/001000110/010000000/110000000/100000000/001111111'],
  blades:['#ff956a','100000001/210000012/021000120/002101200/000222000/010121010/001202100/012010210/100000001'],
  study:['#ffdf74','000000000/111000111/122111221/121212121/122212221/121212121/122212221/111111111/000010000'],
  ore:['#71e6ff','000011000/001122100/011222210/112212211/012101120/001222100/011221110/111111111/000000000'],
  pick:['#a3edfc','001110000/000221100/000012210/000010220/000100121/001000011/010000001/110000000/100000000'],
  heart:['#ff94ab','000000000/011001110/122111111/121111111/111111111/011111110/001111100/000111000/000010000'],
  flag:['#ff7650','010000000/011110000/011111110/012211111/011111111/011100011/010000000/010000000/111000000'],
  paw:['#ffbc6f','000000000/001001100/011101100/001000001/100010001/100111000/001222100/011111110/001101100'],
  scroll:['#c69bff','111111111/021111120/021221120/021111120/021221120/021111120/021221120/021111120/111111111'],
  cart:['#ffd267','000000000/000011000/001122100/001111110/121222121/011111110/001000100/012101210/001000100'],
  leaf:['#82eda2','000000011/000011121/000121211/000112110/110121100/121110000/011100000/000100000/000100000'],
  star:['#69f8ef','000010000/000121000/001121100/011222110/112222211/011222110/001121100/000121000/000010000']
 };
 for(const v of Object.values(glyph))v[1]=v[1].split('/');
 let pins=[],next=[],world;
 function kind(p){
   const j=p.job,d=p.duty;
   if(hillMap.active(p))return hillMap.role(p);
   const magic=spellView.sign(p);if(magic)return magic;
   const role=courtMap.mark(p);if(role)return role;
   if(d?.thank)return 'heart';
   if(d?.torch||j?.torch)return 'lantern';
   if(d?.convoy)return 'cart';
   if(d?.guardFor||j?.recoverGoods)return 'shield';
   if(j?.rob)return 'blades';
   if(p.molt||j?.shift||p.awakeUntil>w.time)return 'paw';
   if(j?.demon)return 'mask';
   if(j?.comfort)return 'shield';
   if(j?.meeting)return 'scroll';
   if(j?.branch)return 'flag';
   if(j?.scheme==='掉包经卷')return 'scroll';
   if(j?.scheme==='矫令撤军')return 'flag';
   if(j?.scheme==='离间挚友')return 'broken';
   if(j?.scheme==='暗破山防')return 'flame';
   if(j?.scheme==='窃取法宝'||j?.demand)return 'gem';
   if(j?.plot||j?.leverage)return 'letter';
   if(j?.trial)return 'thunder';
   if(j?.ward||j?.backup)return 'shield';
   if(j?.hallVisit)return j.rival?'blades':'shrine';
   if(j?.foe)return 'blades';
   if(j?.retreat||j?.rootStudy)return 'star';
   if(d?.army)return 'flag';
   if(d?.route)return d.road||!d.toTown&&!d.unload?'hammer':'cart';
   if(j?.pickFair)return j.fairLot?'cart':'hammer';
   if(j?.fair)return 'lantern';
   if(j?.ferry)return 'ferry';
   if(d?.mine&&!d.returning)return d.cargo?'ore':'pick';
   if(d?.peer&&!d.returning)return 'blades';
   if(j?.contest||j?.exile)return 'scroll';
   if(j?.recruit||j?.escort||j?.pupils)return 'study';
   if(j?.hunt||j?.guard)return 'paw';
   if(j?.visit||d?.market||d?.to||d?.migrate)return 'cart';
   if(j?.peer)return j.social==='道侣合修'?'heart':'blades';
   if(j?.hall)return 'leaf';
   if(j?.site)return 'star';
   if(p.action==='斗法'||p.action==='寻仇'||p.action==='攻山')return 'blades'
 }
 function target(p){
   if(hillMap.active(p))return hillMap.target(p);
   const d=p.duty;
   if(d?.trip)return w.tripTarget(p);
   if(d?.clinic)return w.person(d.clinic)?.job?.tent;
   if(d?.army)return w.village(d.returning?p.home:w.campaigns?.find(c=>c.id===d.army)?.target);
   if(d?.market)return w.village(d.returning||d.pickup?p.home:d.market);
   if(d?.to)return d.returning||d.pickup?w.village(p.home):w.sect(d.to);
   if(d?.migrate)return w.village(p.home)?.colony;
   const j=p.job;
   if(j?.journeyVein!=null)return w.springs[j.journeyVein];
   if(j?.aboard){
     const boat=w.boats?.find(a=>a.guest===p.uid);
     if(boat)return w.village(boat.back?boat.from:boat.to)?.pier
   }
   if(j?.shieldMate||j?.rob||j?.recoverGoods)return w.person(j.shieldMate||j.rob||j.recoverGoods);
   if(j)return w.jobTarget(p);
   return p.goal
 }
 function sprite(b,k,x,y,u=1){
   const [c,rows]=glyph[k];
   for(let j=0;j<9;j++)for(let i=0;i<9;i++){
     const px=rows[j][i];if(px!=='0')b(x+i*u,y+j*u,u,u,px==='2'?'#fff6ce':c)
   }
 }
 // Both kinds of screen markers use the same fixed 18px glyphs. Keep one
 // small atlas, independent of the number of units and of the current world.
 const stamps=new Map(),atlas=tileCanvas(18*Object.keys(glyph).length,18);
 const ink=pen(atlas.getContext('2d'));
 function marker(k,x,y){
   if(!stamps.has(k)){
     const left=18*stamps.size;
     sprite(ink,k,left,0,2);stamps.set(k,left)
   }
   g.drawImage(atlas,stamps.get(k),0,18,18,Math.round(x),Math.round(y),18,18)
 }
 function ring(x,y,r,c,t){
   g.save();g.strokeStyle=c;g.lineWidth=1;g.globalAlpha=.8;
   g.beginPath();g.ellipse(x,y,r,r*.48,0,0,Math.PI*2);g.stroke();
   g.setLineDash([5,4]);g.lineDashOffset=-t*8;
   g.beginPath();g.ellipse(x,y,r+3,r*.48+2,0,0,Math.PI*2);g.stroke();g.restore()
 }
 function stages(b,t,actors){
   const occupied=new Set();
   for(const p of actors){
     const d=p.duty,j=p.job;
     if(!(d?.peer&&!d.returning||j?.recruit))continue;
     const v=w.village(d?.dest||j?.recruit);
     if(dist(p,v)>13||occupied.has(v.id))continue;
     occupied.add(v.id);
     const x=Math.round(v.x*U),y=Math.round((v.y+5)*U),duel=!!d?.peer;
     if(!mapArt.draw(g,duel?'擂台':'招徒',x,y+8,47)){
       const c=duel?'#b53535':'#137779',trim=duel?'#ffca61':'#8bffef';
       b(x-21,y-6,43,16,'#492c23');b(x-20,y-5,41,12,'#cc8549');
       for(let i=-4;i<=5;i+=3)b(x-19,y+i,39,2,'#f3bc72');
       b(x-17,y-4,35,10,c);b(x-16,y-3,33,8,duel?'#99332a':'#226468');
       for(const side of [-1,1]){
         const xx=x+side*20;
         b(xx,y-25,1,26,'#4b2829');b(xx-1,y-26,3,3,trim);
         b(xx-3,y-22,7,11,c);b(xx-3,y-21,7,1,trim);b(xx-2,y-13,5,1,trim);
         b(xx-1,y-18,3,3,trim);b(xx,y-19,1,5,trim)
       }
     }
     if(duel&&d.round){
       const h=Math.sin(t*11)*4;
       b(x-1,y-14+h,2,11,'#ffea88');b(x-4,y-10+h,9,2,'#fffde1')
     }
     if(!duel&&j.wait){
       const yy=y-11+Math.sin(t*4)*2;
       oval(g,x,yy,4,5,'#61d8ee');oval(g,x,yy,2,3,'#fffee1');
       ring(x,y,6,'#9dfff5',t)
     }
   }
 }
 // Only measure the HUD when it changes. Keep action pins and place names
 // outside its real hit boxes, including the optional sampler controls.
 let controls,safe,bounds=[],dirty=true,watching=false;
 const invalidate=()=>{dirty=true};
 const sizes=typeof ResizeObserver==='function'?new ResizeObserver(invalidate):null;
 function hudBounds(){
   const active=!!window.sceneWatch?.subject;
   if(!controls||active!==watching||dirty){
     watching=active;dirty=false;
     const items=document.querySelectorAll('header .brand,header .clock,#kingdomStrip,#kingdomSupport,#zoom,#craftDock,#lifeDock,#sceneTab,#watchSeat,#feed,#realmDock,#riftAlert,#riftPlacer,#riftPicker,#hint,footer>.bar');
     if(!controls||controls.length!==items.length){
       sizes?.disconnect();controls=[...items];
       for(const el of controls)sizes?.observe(el);
       sizes?.observe(document.querySelector('footer'));
       sizes?.observe(document.querySelector('#hud'))
     }
     bounds=[];
     safe=document.querySelector('#hud').getBoundingClientRect();
     if(safe.top>0)bounds.push({x:width/2,half:width/2,top:0,base:safe.top});
     if(safe.bottom<height)bounds.push({x:width/2,half:width/2,top:safe.bottom,base:height});
     if(safe.left>0)bounds.push({x:0,half:safe.left,top:0,base:height});
     if(safe.right<width)bounds.push({x:width,half:width-safe.right,top:0,base:height});
     for(const el of controls){
       const r=el.getBoundingClientRect();
       if(r.width&&r.height)bounds.push({id:el.id,x:r.left+r.width/2,half:r.width/2+4,top:r.top-3,base:r.bottom+5})
     }
   }
   return bounds
 }
 function hudRect(){hudBounds();return safe}
 function ground(b,t){
   if(world!==w){world=w;pins=[]}
   next=[];
   for(const v of w.villages){
     if(!v.mine||!w.dry(v.mine.x,v.mine.y))continue;
     const x=v.mine.x*U,y=v.mine.y*U;
     oval(g,x,y,13,4,'#382e2a77');
     if(mapArt.draw(g,'矿洞',x,y+4,25))continue;
     for(let i=-2;i<=2;i++){
       const h=10-Math.abs(i)*3;
       b(x+i*5-3,y-h,6,h,'#394253');b(x+i*5-2,y-h,4,3,'#8196a8')
     }
     b(x-5,y-7,11,8,'#251f29');b(x-6,y-8,2,10,'#b4723f');b(x+5,y-8,2,10,'#b4723f');b(x-7,y-9,15,2,'#edb768');
     b(x-4,y+1,2,5,'#665246');b(x+3,y+1,2,5,'#665246');
     b(x-10,y-6,2,5,'#58d4ee');b(x-9,y-7,2,2,'#c8fffa')
   }
   const traced=window.sceneWatch?.tracing||(following&&focus?.uid?focus:null);
   if(window.sceneWatch?.tracing){
     g.save();g.setTransform(dpr,0,0,dpr,0,0);
     wayfinder.draw(t);
     g.restore()
   }else if(traced){
     const a=target(traced);
     if(a&&dist(traced,a)>4){
       const c=glyph[kind(traced)||'star'][0];
       g.save();g.strokeStyle=c;g.lineWidth=1;g.setLineDash([3,4]);g.lineDashOffset=-t*12;
       g.beginPath();g.moveTo(traced.x*U,traced.y*U);g.lineTo(a.x*U,a.y*U);g.stroke();g.restore();
       ring(a.x*U,a.y*U,10,c,t)
     }
   }
 }
 function priorityOf(p,j,d){
   if(window.sceneWatch?.subject===p)return 12;
   if(p.prowl)return p.prowl.grain?10:8;
   if(j?.rain)return j.wait?10:7;
   if(d?.repel||d?.grain)return 8;
   if(hillMap.sheltering(p))return 4;
   if(d?.thank)return d.wait?9:6;
   if(j?.torch||d?.torch)return p.action==='点亮心灯'?9:6;
   if(j?.pickFair||d?.unload)return j?.wait||d?.hits?9:6;
   if(j?.fair)return j.host===p.uid?j.wait?8:5:2;
   if(j?.shieldMate||j?.sparedBy)return 10;
   if(j?.rob||j?.recoverGoods)return j.wait?9:7;
   if(d?.convoy)return 6;
   if(d?.guardFor)return 4;
   if(j?.wait&&(j.appointment||j.pardon||j.care||j.petition||j.writ))return 9;
   if(spellView.trace(p))return 8;
   if(j?.front)return j.front===p.uid?6:j.cargo?5:1;
   if(courtMap.mark(p)&&!j.homeward)return j.jailed?3:j.watch?4:j.wait>1||j.cargo||j.gaoler||j.haul?7:5;
   if(secretMap.active(p)||j?.trial)return 5;
   if(j?.hallVisit||j?.foe)return 4;
   if(d?.army||d?.trip||j?.contest||j?.exile||j?.recruit||j?.escort)return 3;
   return j?.social||d?.market||d?.to?2:1
 }
 function headroom(p){
   if(p.job?.rain&&p.job.wait)return 12;
   if(p.job?.clinic&&p.job.open)return 11;
   if(p.prowl?.wait&&!p.prowl.back||p.job?.jailed||p.job?.front===p.uid)return 9;
   if(p.duty?.repel||p.job?.petition||p.job?.writ)return 8;
   if(p.duty?.torch||p.duty?.thank||p.duty?.grain||p.duty?.guardFor)return 6;
   return p.home?4:6
 }
 const strikes=new Set(['祠前比试','斗法','降妖','寻仇','擂台比武','擂台应战','同门切磋','村口练武','逼宫争掌','争夺掌门','山门应争','列阵攻城']);
 function swings(a){
   return strikes.has(a)||a==='开采玄铁'||a==='伐木'||a==='耕作'
 }
 function actor(p,b,x,y,t,compact=false){
   const k=kind(p),d=p.duty,j=p.job,a=p.action;
   if(k){
     const priority=priorityOf(p,j,d);
     if(priority>1||p===focus||scale>3)next.push({p,k,priority,x:x/U,y:y/U,compact})
   }
   if(scale<2.6&&focus!==p)return;
   if(compact&&strikes.has(a))return;
    if(p.mind?.sealed){
      const angle=t*2+p.uid,xx=x+Math.cos(angle)*9,yy=y-15-2*Math.sin(angle*2);
      oval(g,xx,yy,5,5,'#123e4ab0');sprite(b,'wisp',xx-4,yy-5);
      for(let i=1;i<=3;i++)b(x+Math.cos(angle-i*.36)*9,yy+i*2,1,1,i===1?'#ffefac':'#7bfff5')
    }
   const swing=Math.sin(t*8+p.uid),flip=p.left?-1:1;
   if(swings(a)){
     const size=figureSize(p);
     g.save();g.translate(x+flip*3*size,y-(5+flightHeight(p,t))*size);
     g.scale(flip*size*.8,size*.8);g.rotate(.86+swing*.94);
     const weapon=strikes.has(a),axe=a==='伐木';
     if(!mapArt.draw(g,weapon?'长剑':axe?'斧头':'铁镐',axe?1.8:0,3,weapon?17:13)){
       b(-1,-10,2,13,'#693c27');
       if(weapon){
         b(-2,-4,5,1,'#ffcd64');b(0,-13,2,9,'#93dbff');b(0,-14,1,10,'#fffcea')
       }else{
         b(-4,-10,9,2,'#cfe5f0');b(4,-9,1,3,'#93a8be')
       }
     }
     g.restore();
     if(swing>.4)for(let i=0;i<4;i++)b(x+flip*(8+i*2),y-3-(i%3)*3*swing,2,1,'#fff796')
   }else if(a==='捕鱼'){
     b(x+3,y-11,1,8,'#bc8050');b(x+4,y-11,6,1,'#e9ba78');b(x+9,y-10,1,11,'#d0f0ff');b(x+9,y+swing,2,2,'#f06241')
   }
   if(!d?.convoy&&(d?.cargo||d?.market&&!d.pickup||d?.to&&d.food)){
     const xx=x-flip*10;
     if(!mapArt.draw(g,d.cargo?'矿车':'货车',xx,y+1,13,p.left)){
       b(xx-5,y-6,11,5,'#673d2d');b(xx-4,y-5,9,3,'#d58b45');b(xx-4,y-2,3,3,'#3a2a26');b(xx+2,y-2,3,3,'#3a2a26');
       b(xx-3,y-1,1,1,'#ffc978');b(xx+3,y-1,1,1,'#ffc978');
       if(d.cargo)sprite(b,'ore',xx-4,y-12);else{b(xx-3,y-9,7,4,'#ffce68');b(xx,y-9,1,4,'#9c472f')}
     }
   }
   if(j?.pupils&&j.wait||j?.peer&&j.wait){
     ring(x,y,14,glyph[k||'star'][0],t);
     if(j?.pupils){
       for(let i=0;i<5;i++)b(x+Math.sin(t+i*7)*10,y-(t*10+i*5)%25,1,3,'#fff1a0')
     }
   }
   if(a==='村塾研读'||a==='编修农书'||a==='上山听讲'&&j&&dist(p,j)<3)sprite(b,'study',x-4,y-8);
   if(a==='道侣合修'&&j?.wait)sprite(b,'heart',x-4,y-22+swing);
   if(a==='出走投魔'||a==='妒极投魔')for(let i=0;i<4;i++)b(x+Math.cos(t*5+i)*5,y-(t*15+i*5)%19,2,3,'#c16aff')
 }
 const effects={领货:'cart',挡剑:'shield',警锣:'paw',甘霖:'rain',留手:'heart',燃灯:'lantern',交镖:'coin',守镖:'shield',劫货:'chest',痊愈:'leaf',谢恩:'heart',得卷:'scroll',撤令:'flag',入囚:'cages',止戈:'truce',护军:'shield',护城:'shield',赈济:'heart',共脉:'gem',争脉:'blades',补给:'cart',悟法:'star',精进:'blades',著书:'scroll',悟道:'study',复宗:'shrine',遗箱:'chest',入库:'chest',掌印:'seal',继位:'seal',补阵:'shield',密令:'eye',脱困:'key',和约:'truce',纳贡:'coin',救援:'key',得宝:'gem',决裂:'broken',破阵:'flame',开山:'shrine',化形:'paw',识破:'letter',议事:'scroll',结缘:'heart',拜师:'study',讲法:'study',夺魁:'blades',入魔:'scroll',结契:'paw',交矿:'ore',淬炼:'ore',还乡:'heart',易主:'flag',立国:'flag',武进:'blades',授业:'study',开矿:'pick',赠材:'ore',和解:'heart',育兽:'paw',灵兽托孤:'paw',灵宝:'star',合修:'heart',结交:'heart',同门切磋:'blades',道侣合修:'heart',灵宴:'cart',炼丹:'leaf'};
 Object.assign(effects,{明魂:'wisp',结印:'wisp',护心:'shield',立脉:'roots',引脉:'roots',返祖:'roots',续篇:'scroll',著经:'scroll'});
 // Preserve action cues at the subject's feet, even at a crowded gate.
 function intensity(fx){
   const lead=window.sceneWatch?.subject||(following&&focus?.uid?focus:null);
   if(!lead||scale<4||!fx.actor||fx.actor===lead.uid||Math.abs(fx.x-lead.x)>12||Math.abs(fx.y-lead.y)>12)return 1;
   const p=w.person(fx.actor);
   return p&&courtMap.inScene(lead,p)?1:.18
 }
 function events(t,coversFace){
   if(mode==='roadRun'){pins=[];return}
   const b=pen(g);
   for(const fx of w.fx){
     const k=effects[fx.type];
     if(k&&!fieldView.suppress(fx)&&!window.tribeView?.active){
       const x=X(fx.x),y=Y(fx.y)-Math.max(22,scale*6)-fx.t*40;
       if(x<-36||x>width+36||y<-36||y>height+36)continue;
       if(coversFace(x,y,14,14)&&!(fx.actor&&(fx.actor===focus?.uid||fx.actor===window.sceneWatch?.subject?.uid)))continue;
       g.save();g.globalAlpha=intensity(fx)*Math.min(1,(1-fx.t)*3);
       oval(g,x,y,13,13,'#113439cc');marker(k,x-9,y-9);
       for(let i=0;i<6;i++){
         const a=i*Math.PI/3+fx.t,r=14+fx.t*18;
         b(x+r*Math.cos(a),y+r*Math.sin(a),3,3,glyph[k][0])
       }
       g.restore()
     }
   }
   const last=new Set(pins.map(pin=>pin.p.uid));pins=[];
   if(fieldView.busy||tool||qiView.active||window.mapHud?.clean||window.clashView?.active||window.tribeView?.active||!$('#shade').hidden)return;
   const max=width<600?4:8;
   const distance=p=>Math.abs(p.x-cx)+Math.abs(p.y-cy);
   next.sort((a,b)=>b.priority-a.priority||Number(last.has(b.p.uid))-Number(last.has(a.p.uid))||distance(a.p)-distance(b.p));
   const groups=new Set();
   for(const {p,k,x:ax,y:ay,compact} of next){
     if(fieldView.quiet(p)||p.conjure||p.dread)continue;
     if(pins.length===max)break;
      if(mode==='site'&&focus?.relic&&dist(p,focus)<14)continue;
     if(following&&p===focus||window.sceneWatch?.subject===p&&!window.sceneWatch.tracing)continue;
     if(window.sceneWatch?.subject&&p!==window.sceneWatch.subject&&(wayfinder.overview||dist(p,window.sceneWatch.subject)<13))continue;
     const group=courtMap.gathering(p);
     if(group&&groups.has(group))continue;
     if(compact&&p.job?.ward)continue;
     const offset=headroom(p);
     const x=X(ax),base=Y(ay),y=base-23-Math.round(scale*offset);
     const spell=spellView.trace(p);
     const verb=scale<3.6?'':spell?spell.power?w.powerRule(spell.power).name:spell.heal?'援护':spells[spell.kind].name:['斗法','寻仇','降妖'].includes(p.action)?'':courtMap.verb(p);
     const half=verb?(verb.length>2?38:31):14;
     if(window.sceneWatch?.tracing&&wayfinder.covers(x,y,half*2,39))continue;
     if(window.riftView?.coversLord(x,y,half))continue;
     if(w.riftGates?.some(a=>Math.abs(x-X(a.x))<half+Math.max(18,scale*4)&&
       y>Y(a.y)-Math.max(65,scale*10)-16&&y<Y(a.y)+20))continue;
     if(w.realms&&window.realmView?.hit(x,y,half+3,18))continue;
     if(bounds.some(a=>Math.abs(x-a.x)<half+a.half&&y+20>a.top&&y-15<a.base))continue;
     if(x<half+5||x>width-half-5||y<91||y>height-105||x>width-83&&Math.abs(y-height/2)<100||
       plaques.some(q=>Math.abs(x-q.x)<q.w/2+half+3&&Math.abs(y-q.y)<30)||
       pins.some(q=>Math.hypot(x-q.x,y-q.y)<Math.max(57,half+q.half+8,compact&&q.k===k?Math.max(130,scale*16):0))||
       coversFace(x,y,half,17))continue;
     if(group)groups.add(group);
     pins.push({p,k,x,y,half});
     g.save();g.fillStyle='#102e36ef';g.strokeStyle=glyph[k][0];g.lineWidth=1.6;
     drawLabelBox(g,x-half,y-14,2*half,28,8);
     g.fillStyle=g.strokeStyle;g.beginPath();g.moveTo(x-4,y+14);g.lineTo(x,y+19);g.lineTo(x+4,y+14);g.fill();
     marker(k,x-half+5,y-9);
     if(verb){g.fillStyle='#fff6d3';g.font='bold 13px Microsoft YaHei,sans-serif';g.fillText(verb,x+11,y+1)}
     g.restore()
   }
 }
 function pick(x,y){return pins.find(a=>Math.abs(x-a.x)<=a.half+3&&Math.abs(y-a.y)<=17&&w.people.includes(a.p))?.p}
 return {ground,stages,actor,swings,events,pick,effects,headroom,sprite,intensity,target,kind,hudBounds,hudRect,invalidate}
})();

;
﻿'use strict';
const shippingMap=(()=>{
  const colors={海盐:'#84dffa',山茶:'#8fdf67',灵芝:'#ff8762',青瓷:'#79f1db'};
  function crate(b,x,y,goods){
    if(colors[goods]&&mapArt.draw(g,goods,x,y+1,11))return;
    b(x-4,y-5,9,6,'#743d29');b(x-3,y-4,7,4,'#ce7937');b(x-4,y-5,9,1,'#ffc875');
    const c=colors[goods]||'#fdc55c';
    if(goods==='灵芝'){
      b(x-1,y-9,2,4,'#ffe3a3');b(x-4,y-10,8,3,'#aa3222');b(x-3,y-11,6,3,c);b(x-2,y-10,3,1,'#ffcd67')
    }else if(goods==='青瓷'){
      b(x-1,y-12,3,3,c);b(x-2,y-12,5,1,'#377d86');b(x-3,y-9,7,4,'#2e9899');b(x-2,y-9,5,4,c);b(x-2,y-8,1,2,'#efffff')
    }else if(goods==='山茶'){
      b(x-4,y-10,3,3,'#498f4b');b(x-3,y-9,3,3,c);b(x+2,y-11,3,4,'#319d6b');b(x,y-9,3,4,c)
    }else{
      b(x-3,y-7,7,2,c);b(x-2,y-8,4,2,'#fffbea');b(x,y-10,2,3,'white')
    }
  }
  function roads(b,t){
    const left=-X(0)*U/scale-8,right=(width-X(0))*U/scale+8;
    const top=-Y(0)*U/scale-8,bottom=(height-Y(0))*U/scale+8;
    for(const r of w.roads||[]){
      for(let i=6;i<Math.min(r.built,r.path.length-6);i++){
        const k=r.path[i],x=(k%W)*U,y=Math.floor(k/W)*U;
        if(x<left||x>right||y<top||y>bottom)continue;
        b(x-1,y-1,5,5,'#77491eb3');b(x,y,3,3,'#dfb071');
        if(k%2)b(x+1,y+1,2,1,'#ffe29d');
        if(i%23===10){
          b(x+3,y-6,1,8,'#6e432f');b(x+1,y-6,6,3,'#82472a');b(x+1,y-6,5,2,'#ffd174')
        }
      }
    }
    for(const v of w.villages){
      if(v.special&&v.stock)crate(b,v.x*U+22,v.y*U+6,v.special);
      if(!v.portReady||!v.pier)continue;
      const x=v.pier.x*U,y=v.pier.y*U;
      oval(g,x,y+2,15,6,'#15405288');
      if(!mapArt.draw(g,'渡口',x,y+7,29)){
        for(let i=-5;i<=5;i+=2){
          b(x-12,y+i,25,2,'#653420');b(x-12,y+i,24,1,'#df974c')
        }
        for(const dx of [-11,10]){
          b(x+dx,y-9,2,17,'#603824');b(x+dx,y-9,2,2,'#ffc885')
        }
        b(x-9,y-23,1,20,'#472f1e');b(x-8,y-22,8,10,'#b33a2d');b(x-8,y-21,8,1,'#ffd070');
        b(x-5,y-19,2,5,'#ffea95');b(x-7,y-17,6,1,'#ffea95');
      }
      crate(b,x+5,y-1,v.special);
      for(let i=0;i<3;i++)b(x-9+i*7+Math.sin(t*2+i)*2,y+8,5,1,'#aff5ec')
    }
  }
  function fairs(b,t,guests){
    const drawn=new Set();
    for(const p of guests){
      if(drawn.has(p.job.fair))continue;
      drawn.add(p.job.fair);
      const s=w.sect(p.job.fair);
      const x=s.x*U,y=(s.y+5)*U,c=colors[p.job.goods];
      oval(g,x,y,24,13,'#3e302489');oval(g,x,y,22,11,c);oval(g,x,y,20,10,'#713532');
      for(let i=-1;i<=1;i+=2){
        b(x+i*22,y-25,2,29,'#672d20');b(x+i*22-3,y-24,8,13,c);b(x+i*22-2,y-21,6,6,'#794332');
        b(x+i*22,y-20,2,4,'#ffeba7')
      }
      b(x-21,y-23,44,1,'#845123');
      for(let i=-2;i<=2;i++){
        const a=x+i*8+Math.sin(t*2+i),h=y-23+Math.round(Math.sin(t*2+i));
        b(a,h,1,10,'#ffc55c');b(a-2,h+2,5,6,'#c83b26');b(a-1,h+3,3,4,'#ffbc41')
      }
      b(x-9,y-2,19,4,'#f4c27a');b(x-8,y+2,2,4,'#68291e');b(x+6,y+2,2,4,'#68291e');
      const goods=p.job.goods;
      if(!w.person(p.job.host)?.job?.fairLot){
        // Before handover there is only an empty table with two open baskets.
        for(const u of [-6,6]){
          b(x+u-4,y-7,9,6,'#814633');b(x+u-5,y-7,11,2,'#e8b174');
          b(x+u-3,y-6,7,2,'#3d2c29');b(x+u-3,y-3,7,1,'#ca8c55')
        }
        continue
      }
      if(goods==='青瓷'){
        crate(b,x,y-4+Math.sin(t*3)*2,goods);
        for(let i=0;i<5;i++)b(x+Math.cos(t*2+i*1.25)*9,y-10+Math.sin(t*2+i*1.25)*6,2,2,'#fffbbc')
      }else{
        if(goods==='灵芝'){
          b(x-4,y-7,9,5,'#ff6d1f');b(x-2,y-8,5,5,'#fff050');
          oval(g,x,y-10,7,5,'#274348');b(x-8,y-13,17,2,'#ffc96e');b(x-5,y-15,11,2,'#73aca1');
          b(x-1,y-17,3,2,'#ffbe45');b(x-2,y-10,5,2,'#fcb442')
        }else if(goods==='山茶'){
          b(x-4,y-9,9,6,'#56843c');b(x-2,y-11,5,2,'#deec82');b(x+4,y-8,3,2,'#94be52');
          for(const i of [-8,8]){b(x+i-2,y-6,4,3,'#fceacc');b(x+i-2,y-6,4,1,c)}
        }else{
          for(const i of [-6,0,6]){
            b(x+i-2,y-6,5,3,'#f6e9ca');b(x+i-3,y-7,7,2,'#80c5e5');
            b(x+i-2,y-9,5,2,'#fff7cd');b(x+i,y-10,2,2,'#f8aa36')
          }
        }
        for(let i=0;i<4;i++)b(x+Math.sin(t*4+i)*4,y-(goods==='灵芝'?17:10)-(t*6+3*i)%10,2,2,'#fff5cecc')
      }
    }
  }
  function caravan(p,b,x,y,t){
    const d=p.duty,j=p.job;
    if(d?.convoy){
      const dir=p.left?-1:1;
      const halted=p.action==='守住货担'||p.action==='村口候镖';
      const step=halted||paused?0:Math.sin(t*10);
      g.save();g.translate(x,y);g.scale(dir,1);
      // The pack and the mule share the same vertical step.
      for(let i=0;i<9;i++)b(-3-i,-6+Math.sin(i*.36)*1.9-i*.29,1,1,'#e9c07e');
      const u=-17,v=step*.55;
      oval(g,u,0,10,2.6,'#2f282766');
      if(!mapArt.draw(g,'驮骡',u+1,v,22)){
        for(let i=0;i<4;i++){
          const x0=u+[-5,-3,3,5][i],s=i===1||i===2?-1:1;
          const dx=Math.round(s*step*1.6),k=Math.max(0,Math.sin(t*10+s*1.6))*(halted||paused?0:1);
          b(x0,-5,2,4,i%2?'#7f492e':'#432c28');
          b(x0+dx*.5,-3,2,3,i%2?'#9b613a':'#523426');b(x0+dx,-k,2,1.6,'#35243a')
        }
        b(u-7,v-10,14,7,'#4a3033');b(u-6,v-9,12,5,'#9d5735');
        b(u-8,v-9,2,5,'#463038');b(u-9,v-6+step,2,4,'#41263a');
        b(u+4,v-14,5,9,'#54313a');b(u+5,v-14,4,8,'#b07344');
        b(u+5,v-18,2,5,'#6e4536');b(u+8,v-17,2,4,'#6b4131');
        b(u+7,v-13,6,5,'#593439');b(u+7,v-12,5,3,'#d69458');
        b(u+8,v-13,1,2,'#241e2c');b(u+10,v-11,3,2,'#ffe1ac');b(u+6,v-10,4,1,'#fbc559');
        b(u-5,v-11,9,7,'#723a2d');b(u-5,v-10,9,5,'#b33237');b(u-5,v-6,9,1,'#e9b75c');
      }
      if(d.goods)crate(b,u-1,v-10,d.goods);
      else{
        const wood=d.good==='木器',col=wood?'#a66d37':'#e0ac5b';
        b(u-6,v-16,10,7,'#572e28');b(u-5,v-15,8,5,col);
        b(u-4,v-17,6,2,wood?'#8c5026':'#ffdf8c');
        b(u-2,v-16,2,7,'#fff0b0');b(u-6,v-13,10,1,'#f7d570')
      }
      g.restore()
    }else if(d?.guardFor||j?.rob||j?.recoverGoods){
      const bad=!!j?.rob,mark=w.person(d?.guardFor||j?.rob||j?.recoverGoods);
      const facing=mark&&dist(p,mark)<4?(mark.left?-1:1)*(d?.guardFor?1:-1):p.left?-1:1;
      const side=facing;
      const clash=p.action==='迎战劫匪'||p.action==='拦路夺货'||p.action==='拦截索镖';
      if(!bad){
        const dx=x-5;
        b(dx,y-20,1,19,'#593529');
        for(let i=0;i<9;i++)b(dx-i,y-19+Math.sin(t*5+i/2),1,8-i/2,i%3?'#1c8679':'#4dd6ab');
        b(dx-1,y-21,3,3,'#ffdb69')
      }
      g.save();g.translate(x+side*3,y-4);g.scale(side,1);
      g.rotate(clash?1.05+Math.sin(t*11)*.62:.35);
      b(-1,-12,3,14,'#3c3040');b(0,-12,2,10,'#b8eaee');b(1,-14,1,10,'#fff8cd');b(-2,-4,5,2,'#e28c32');
      if(clash)for(let i=0;i<5;i++)b(-4+i*2,-14-(t*18+i*5)%6,1,2,i%2?'#ffe08b':'#fff');
      g.restore()
    }
  }
  function labor(p,b,x,y,t){
    const j=p.job;
    if(j?.pickFair){
      const at=j.wait&&j.pickFair==='carry',dir=at?-1:p.left?1:-1;
      const u=x+dir*(8+(at?j.wait:0)),v=y-3+Math.sin(t*6)*.6;
      b(u-5,v,11,2,'#66382a');b(u-4,v,9,1,'#ffc779');
      b(u-3,v+2,2,2,'#2a3440');b(u+2,v+2,2,2,'#2a3440');
      if(j.fairLot||j.wait)crate(b,u,v-1,j.goods);
      if(j.wait)for(let i=0;i<3;i++)b(u+Math.cos(t*5+i*4)*5,v-6-(i*4+t*12)%12,2,2,'#ffe7a0');
      return
    }
    const d=p.duty;
    if(!d?.route||d.returning||d.convoy)return;
    if(d.goods&&!d.pickup){
      const xx=x+(p.left?10:-10);
      b(xx-4,y-2,10,2,'#632d17');b(xx-3,y,2,2,'#422b23');b(xx+2,y,2,2,'#422b23');crate(b,xx,y-3,d.goods)
    }else if(d.road||!d.toTown&&!d.unload){
      g.save();g.translate(x+2,y-6);g.rotate(.85+Math.sin(t*10)*.85);
      b(0,-9,2,12,'#ad611e');b(-2,-11,7,4,'#3e4246');b(-2,-11,7,1,'#e8eff2');g.restore();
      if(Math.sin(t*10)>.5)for(let i=0;i<4;i++)b(x+7+2*i,y-(i%3)*2,2,2,'#fee5af')
    }
  }
  function ships(b,t){
    for(const boat of w.boats||[]){
      if(focus===boat&&following){
        g.save();g.strokeStyle='#fff2a5bb';g.setLineDash([3,5]);g.lineWidth=1;g.lineDashOffset=-t*7;
        g.beginPath();
        for(let i=boat.i;i>=0&&i<boat.path.length;i+=boat.back?-1:1){
          const k=boat.path[i];g.lineTo((k%W+.5)*U,(Math.floor(k/W)+.5)*U)
        }
        g.stroke();g.restore()
      }
      const x=boat.x*U,y=boat.y*U;
      const dx=boat.path[Math.min(boat.path.length-1,boat.i+1)]%W-boat.path[Math.max(0,boat.i-1)]%W;
      const f=(boat.back?-1:1)*(dx<0?-1:1);
      g.save();g.translate(x,y);g.scale(f,1);
      const size=Math.max(1,3/scale);g.scale(size,size);
      if((!boat.moored||boat.back)&&(!boat.wait||boat.boarded||boat.wait<=w.time))for(let i=0;i<6;i++){
        const u=(i*4+t*13)%24;
        b(-13-u,i%2?u*.24:-u*.24,5,1,'#9afffd99')
      }
      g.translate(0,Math.round(Math.sin(t*3+boat.from)));
      oval(g,0,1,17,4,'#1b455888');
      if(!mapArt.draw(g,'渡船',0,1,36)){
        for(let i=0;i<5;i++)b(-16+i,-4+i,33-i*2,1,['#49282b','#ffbe65','#af5227','#74301b','#462831'][i]);
        b(-16,-6,3,3,'#65351e');b(13,-6,4,3,'#65351e');b(16,-8,2,3,'#ffa040');
        b(-3,-29,2,26,'#603823');b(-10,-29,8,4,'#ed4533');b(-8,-28,4,1,'#ffce55');
        for(let i=0;i<16;i++){
          const n=7+Math.round(5*Math.sin(i*.16));
          b(-5,-24+i,n+4,1,i%5===0?'#9f532b':'#ffdc91');b(-4,-24+i,n,1,i%5===0?'#bb7841':'#fff1bc')
        }
      }
      crate(b,-10,-5,boat.goods);
      const guest=boat.boarded&&w.person(boat.guest);
      if(figures.complete&&figures.naturalWidth){
        drawOutfit(g,8,11,-5,11);
        if(guest?.job?.aboard&&!mapArt.draw(g,mapArt.costume(guest),4,-5,10))drawOutfit(g,outfit(guest),4,-5,11)
      }else{
        b(9,-10,3,6,'#223c4a');b(9,-12,3,3,'#ffce9c');b(7,-13,7,2,'#ef902b');
        if(guest?.job?.aboard){b(4,-11,3,7,'#326d6c');b(4,-13,3,3,'#ffce9c');b(3,-14,5,2,'#28223c')}
      }
      g.restore()
    }
  }
  function pick(x,y){
    return w.boats?.find(b=>Math.abs(X(b.x)-x)<Math.max(20,scale*5)&&Math.abs(Y(b.y)-Math.max(scale,3)*4-y)<Math.max(19,scale*5))
  }
  return {roads,fairs,labor,ships,pick,caravan}
})();
function fairDetail(p){
  const j=p.job,host=w.person(j.host),v=w.village(j.vendor);
  if(j.pickFair)return v.name+'的'+j.goods+' → '+(host?.name||w.sect(j.fair).name);
  const buyer=w.person(host?.job?.buyer);
  return v.name+' · '+gatheringNames[j.goods]+' · '+(host?.job?.fairLot?'开席 '+(host.job.wait||0)+'/24':(buyer?.name||'门人')+'取货中')
}
let trackLanding=true;
function trackDock(){
  const boat=focus;
  if(!followAccess.enabled||mode!=='ship'||!following||!trackLanding||!boat?.handler)return;
  const p=w.person(boat.handler),d=p?.duty;
  if(d?.unload===boat.from&&p.home===boat.to&&d.goods===boat.goods){
    watcher.start(p);return true
  }
}
function followShip(boat){
  select(0);center(boat);focus=boat;following=followAccess.enabled;scale=7;
  show('ship',boat.name,false);
  info('<div id="voyage"></div>');
  const switcher=btn('',()=>{
    const next=!(followAccess.enabled&&following&&trackLanding);
    assist.run('自动追货',()=>{following=true;trackLanding=next;shipReadout()})
  },'primary');
  switcher.id='trackLanding';
  btn('',()=>{
    const p=w.person(boat.guest);
    if(w.boats?.includes(boat)&&p?.job?.ferry===boat.from)watcher.start(p);
    else shipReadout()
  }).id='watchPassenger';
  btn('查看水陆商路',routesBook);
  shipReadout()
}
function shipReadout(){
  if(trackDock())return;
  const b=focus;
  const switcher=$('#trackLanding'),on=followAccess.enabled&&following&&trackLanding;
  setReadout('#trackLanding','靠岸后追看这批货 · '+(on?'开':'关'));
  switcher.setAttribute('aria-pressed',String(on));
  if(!w.boats?.includes(b)){
    following=false;$('#trackLanding').hidden=true;$('#watchPassenger').hidden=true;
    $('#voyage').textContent=b.back?'商船已返航':b.handler?'船已靠岸，村民接货返村':'水路已变，航程中止';return
  }
  const status=b.back?'返航':b.moored?'靠岸待卸':b.wait>w.time&&!b.boarded?'等候乘客':'航行中';
  const guest=w.person(b.guest),follow=$('#watchPassenger');
  follow.hidden=!guest?.job?.ferry||guest.job.ferry!==b.from;
  if(!follow.hidden)follow.textContent='观世 · 跟'+guest.name+(b.boarded?b.back?'返航':'乘船游学':'去渡口');
  $('#trackLanding').hidden=!!b.back;
  const from=w.village(b.back?b.to:b.from),to=w.village(b.back?b.from:b.to);
  const end=b.path.length-1,remaining=b.back?b.i:end-b.i;
  const who=follow.hidden?'':' · '+guest.name+(b.boarded?b.back?'随船折返':'随船游学':'赶往渡口');
  $('#voyage').innerHTML='<p>'+from.name+' → '+to.name+' · '+b.goods+'</p><small>'+status+who+
    (remaining>0?' · 余 '+remaining+' 格':'')+'</small><progress max="'+Math.max(1,end)+'" value="'+(end-remaining)+'"></progress>'
}
function convoyDescription(p){
  const j=p.job,d=p.duty;
  if(j?.haul?.stolenFrom)return j.haul.name+' → '+w.sect(p.team).name;
  if(j?.recoverGoods)return '拦截 '+(w.person(j.recoverGoods)?.name||'失去踪迹')+' · '+(w.sect(p.team)?.name||'散修');
  const q=d?.convoy?p:w.person(d?.guardFor||j?.rob),c=q?.duty?.convoy;
  if(!c)return '商队已散';
  if(q!==p)return q.name+' · '+c.cargo+' → '+c.destination;
  const guard=w.convoyGuard(q);
  return c.cargo+' → '+c.destination+' · '+(guard?guard.name+'护送':'独行')
}
function routesBook(){
  following=false;show('routes','水陆商路');
  const n=key=>w.records[key]||0;
  info('<div class="era"><small>灵历 '+w.year+' 年 · 商船 '+(w.boats?.length||0)+' 艘</small><h3>通路 '+n('驿道落成')+'　运抵 '+n('航运抵达')+'　会市 '+n('山门会市')+'</h3></div>');
  info('<h3>渡船 · 点船跟随</h3>');
  for(const b of w.boats||[])btn(w.village(b.from).name+' → '+w.village(b.to).name+'<small>'+b.goods+' · '+(b.back?'返航':b.moored?'待卸':'跟船')+'</small>',()=>followShip(b),'row voyage');
  if(!w.boats?.length)info('<p>渡口建好后，不同特产的村落可开船互市。国战、宗战或休市会让商船返航。</p>');
  info('<h3>驿路行镖 · 点击跟随</h3><div class="lifeStats">'+
    ['接镖','交镖','拦路劫镖','护镖得胜','夺镖','追赃','截回失镖','夺回货物','赃物入库'].map(k=>'<small>'+k+' <b>'+n(k)+'</b></small>').join('')+'</div>');
  info('<p>驮马跟着商人，青旗是镖师，蒙面红巾是劫匪。武修赶到身边才能护镖。若有失手，庇护宗门可派弟子追回货物。</p>');
  const members=w.people.filter(p=>p.duty?.convoy||p.duty?.guardFor||p.job?.rob||p.job?.recoverGoods||p.job?.haul?.stolenFrom);
  for(const p of members)followCourt(p,p.action,convoyDescription(p));
  if(!members.length)info('<small>眼下没有在途镖队。</small>');
  info('<h3>村间驿道</h3>');
  for(const r of w.roads||[])info('<p>'+w.village(r.from).name+' → '+w.village(r.to).name+'　'+(r.built===r.path.length?'已通车':Math.floor(100*r.built/r.path.length)+'%')+'</p>');
  info('<h3>宗门与商队 · 点击跟随</h3>');
  for(const p of w.people.filter(p=>p.duty?.route&&!p.duty.convoy||p.job?.fair||p.job?.ferry))btn(p.name+'<small>'+p.action+'</small>',()=>{
    const boat=w.boats?.find(b=>b.guest===p.uid&&b.boarded);
    if(boat)return followShip(boat);
    center(p);scale=8;inspect(p);following=followAccess.enabled;details()
  },'row');
  info('<h3>各地特产</h3><small>海盐补粮，山茶和青瓷增加市钱，灵芝送入丹房。门人领货回山，当面交给主事，三人到场开席。伤员优先用最后一份灵芝。</small>');
  for(const goods of goodsNames)info('<div class="row">'+goods+' · '+gatheringNames[goods]+'<b>'+n(gatheringNames[goods])+' 次</b></div>');
  for(const v of w.villages)btn(v.name+'<small>'+(v.special?v.special+' × '+v.stock+' · '+(v.portReady?'有码头':'未开渡'):'待勘察')+'</small>',()=>goVillage(v),'row');
  btn('返回山海志',journal)
}

;
﻿'use strict';
const rites=(()=>{
  function halls(b,t){
    for(const v of w.villages){
      if(!v.lineage)continue;
      const x=Math.round((v.x-5)*U),y=Math.round((v.y-4)*U);
      oval(g,x,y,15,4,'#33252266');
      const shrine=mapArt.draw(g,'祠堂',x,y+2,32);
      if(!shrine){
        b(x-10,y-12,21,12,'#702d21');b(x-9,y-10,19,8,'#3f2527');
        for(const i of [-9,-4,4,9]){
          b(x+i,y-11,2,11,'#cc4b26');b(x+i,y-2,2,2,'#f4ba58')
        }
        for(let h=0;h<2;h++){
          const yy=y-11-h*6;
          for(let j=0;j<6;j++){
            const r=14-h*4-j;
            b(x-r,yy-j,2*r+1,1,['#f7bc58','#392d37','#425663','#657982','#41515a','#ffcf70'][j])
          }
          for(const dir of [-1,1])b(x+(13-h*4)*dir-1,yy-3,2,3,'#e4a444')
        }
        for(const dir of [-1,1]){
          b(x+dir*11-2,y-10,4,6,'#ce3427');b(x+dir*11-1,y-9,2,4,'#ffce42')
        }
        b(x-4,y-14,9,9,'#512324');b(x-3,y-13,7,7,'#b83b2b');
        b(x-6,y,14,1,'#f4d5a9');b(x-7,y+1,16,1,'#926d59')
      }
      if(scale>=3){
        g.save();g.fillStyle='#fff2aa';g.textAlign='center';g.textBaseline='middle';
        g.font=shrine?'bold 5px SimSun,serif':'bold 7px SimSun,serif';
        g.fillText(v.lineage,x+.5,y-(shrine?12:9));g.restore()
      }
    }
  }
  function circle(x,y,r,c,t){
    g.save();g.strokeStyle=c;g.lineWidth=.55;g.globalAlpha*=.8;
    g.beginPath();g.ellipse(x,y,r,r*.53,0,0,Math.PI*2);g.stroke();
    g.beginPath();
    for(let i=0;i<=8;i++){
      const a=i*3*Math.PI/4+t;
      g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.53)
    }
    g.stroke();g.restore()
  }
  function signs(p,x,y,b,t,compact=false){
    const j=p.job;
    if(!j)return;
    if(j.trial&&j.pulse){
      const {color:c,waves}=w.trialRule(p),emperor=p.rank===19;
      if(compact){
        // The coloured arc fills as the waves pass. Keep it below the feet.
        const end=Math.PI*2*j.pulse/(waves*16);
        g.save();g.lineWidth=.68;
        g.strokeStyle='#231c4380';g.beginPath();g.ellipse(x,y,5,1.6,0,0,Math.PI*2);g.stroke();
        g.strokeStyle=c;g.beginPath();g.ellipse(x,y,5,1.6,0,0,end);g.stroke();
        if(j.pulse%16<3){
          g.globalAlpha*=.75;g.lineWidth=.5;
          g.beginPath();g.moveTo(x-2,y-24);g.lineTo(x+1,y-21);g.lineTo(x-1,y-21);g.lineTo(x+1,y-17);g.stroke()
        }
        g.restore();return
      }
      if(mode==='roadRun'&&p===focus){
        oval(g,x,y,20,10,'#102040aa');
        oval(g,x,y-8,10,10,'#10192a96')
      }
      if(emperor)circle(x,y,25,'#fff6ae',-t*.6);
      circle(x,y,19,c,t*.8);
      for(let i=0;i<7;i++){
        const h=(t*14+i*9)%38;
        b(x+Math.cos(i*4+t)*14,y-h,1,3,c)
      }
      if(!mapArt.draw(g,'劫云',x+Math.sin(t)*2,y-36+Math.cos(t),48))for(let i=0;i<5;i++){
        const xx=x+(i-2)*8+Math.sin(i*3+t)*3,yy=y-46+Math.cos(t+i)*2;
        oval(g,xx,yy,10,i===2?9:6,'#3c3657');
        oval(g,xx,yy-2,9,i===2?7:5,'#64618d')
      }
      for(let i=0;i<waves;i++)b(x-1+(i-(waves-1)/2)*5,y-47,3,3,j.pulse>=(i+1)*16?c:'#302b46');
      if(p.rank===5){
        g.save();g.strokeStyle=c;g.lineWidth=1.5;
        for(let i=0;i<5;i++){
          const h=(t*12+7*i)%35;
          g.beginPath();g.ellipse(x,y-5-h,17-h*.25,3,-.15,t*5+i,t*5+i+4);g.stroke()
        }
        g.restore()
      }else if(p.rank===15){
        for(let i=0;i<14;i++){
          const h=(t*19+i*7)%34,xx=x+Math.sin(t*2+i)*15;
          b(xx,y-h,3,6,'#f55638');b(xx,y-h+2,2,3,c)
        }
      }else if(j.pulse%16>=11||j.pulse%16<3){
        g.save();
        for(const d of emperor?[-1,1,0]:[0]){
          g.beginPath();g.moveTo(x+d*17,y-41);
          for(let i=0;i<7;i++)g.lineTo(x+Math.sin(i*4+j.pulse+d)*6+d*(17-2*i),y-38+i*4);
          g.lineTo(x,y-8);g.lineWidth=4;g.strokeStyle=emperor?'#e58f36':'#8276ff';g.stroke();
          g.lineWidth=1.7;g.strokeStyle=c;g.stroke()
        }
        g.restore()
      }
    }else if(p.action==='布阵护法'){
      if(compact)return;
      const q=w.person(j.ward);
      if(q?.job?.trial&&dist(p,q)<7){
        g.save();g.strokeStyle='#7dffde';g.lineWidth=1;g.setLineDash([3,2]);g.lineDashOffset=-t*7;
        g.beginPath();g.moveTo(x,y-6);g.lineTo(q.x*U,q.y*U-10);g.stroke();g.restore()
      }
      circle(x,y,7,'#92fbd9',-t)
    }else if(p.action==='族窑烧瓷'){
      const xx=x+10;
      if(!mapArt.draw(g,'瓷窑',xx,y+2,19)){
        oval(g,xx,y-4,8,9,'#633b35');oval(g,xx,y-4,7,8,'#b76039');
        b(xx-3,y-16,7,6,'#84442f');b(xx-4,y-16,9,2,'#ffc383');
        b(xx-4,y-6,9,6,'#51202c');
      }
      for(let i=-3;i<=3;i++){
        const h=3+2*Math.sin(i*4+t*12);
        b(xx+i,y-h,1,h,'#ff8f1e');b(xx+i,y-2,1,2,'#ffe085')
      }
      for(let i=0;i<4;i++){
        const h=(t*8+i*4)%16;
        oval(g,xx+Math.sin(h*.5)*2,y-18-h,2+h*.15,2,'#ede7d2ac')
      }
      b(xx+7,y-5,6,5,'#82ede3');b(xx+8,y-8,4,3,'#d1ffff')
    }else if(p.action==='焚香祭祖'){
      b(x-4,y-3,9,4,'#ac5a25');b(x-5,y-4,11,2,'#ffcc71');
      for(let i=-2;i<=2;i+=2){
        b(x+i,y-10,1,6,'#7d3219');b(x+i,y-11,1,2,'#ff9623');
        const h=(t*7+i+12)%10;
        b(x+i+Math.sin(t+i+h),y-12-h,1,3,'#fff6dccc')
      }
    }else if(p.action==='祠前比试'){
      circle(x,y,8,'#ffdc78',t);
      const q=w.person(j.rival);
      if(j.heir&&q&&dist(q,p)<12){
        const xx=(x+q.x*U)/2,yy=(y+q.y*U)/2-7;
        for(let i=0;i<8;i++){
          const r=3+Math.sin(9*t)*3;
          b(xx+Math.cos(i*.785)*r,yy+Math.sin(i*.785)*r,2,2,'#fff285')
        }
      }
    }else if(compact)return;
    else if(p.action==='静室闭关'||p.action==='择术静修'){
      circle(x,y,9,'#b0cfff',t*.6)
    }else if((j.foe||j.rival)&&scale>3){
      const q=w.person(j.backup||j.foe||j.rival);
      if(q&&dist(q,p)<22){
        g.save();g.setLineDash([2,3]);g.strokeStyle=j.backup?'#71fff0':'#ff9366';
        g.lineDashOffset=-t*8;g.beginPath();g.moveTo(x,y-9);g.lineTo(q.x*U,q.y*U-9);g.stroke();g.restore()
      }
    }
  }
  function beam(x,y,a){
    g.save();g.globalAlpha=Math.max(0,1-a);
    const h=Math.min(400,100+a*500);
    const glow=g.createLinearGradient(x,y,x,y-h);
    glow.addColorStop(0,'#fff6b9');glow.addColorStop(1,'#ffdc4800');
    g.fillStyle=glow;g.fillRect(x-6,y-h,12,h);
    for(let i=0;i<12;i++){
      g.fillRect(x+Math.sin(i*6+a*4)*22,y-h*(i/12),3,7)
    }
    g.restore()
  }
  return {halls,signs,beam}
})();

;
﻿'use strict';
const factionColors=['#da8aff','#55efd3','#ff815d'],factionLabels=['紫标','青标','朱标'];
const secretMap=(()=>{
  function active(p){
    const j=p.job;
    return p.molt||p.awakeUntil>w.time||j?.shift||j?.demon||j?.comfort||j?.plot||j?.leverage||j?.meeting||j?.branch
  }
  function council(b,actors,t){
    const seen=new Set();
    for(const p of actors){
      const id=p.job?.meeting||p.job?.branch;
      if(!id||seen.has(id)||!['派系密会','搭建山门'].includes(p.action))continue;
      seen.add(id);
      const s=w.sect(p.team),x=s.x*U,y=(s.y+7)*U;
      const color=factionColors[w.circles(s).find(c=>c.leader===id)?.slot||0];
      if(p.job.branch){
        const u=p.job.x*U,v=p.job.y*U;
        oval(g,u,v,23,6,'#514134aa');
        if(!mapArt.draw(g,'新山门',u,v+2,41)){
          for(const side of [-1,1]){
            b(u+side*15-2,v-22,5,23,'#592d2b');b(u+side*15-1,v-21,2,20,'#de8758')
          }
          b(u-20,v-23,41,4,'#443441');b(u-18,v-22,37,2,color);
          for(let i=0;i<7;i++)b(u-19+i*6,v-26+Math.abs(i-3),5,3,'#384f62');
        }else b(u-5,v-16,10,1,color);
        continue
      }
      oval(g,x,y,27,9,'#342839c9');oval(g,x,y,24,7,'#dfb778');oval(g,x,y,23,6,'#462954');
      for(const dx of [-25,25]){
        b(x+dx,y-24,1,27,'#5b291f');b(x+dx-1,y-26,3,3,'#ffe183');
        b(x+dx-5,y-23,11,2,'#e6ad69');b(x+dx-4,y-21,9,14,'#49265e');
        b(x+dx-3,y-20,7,12,color);b(x+dx-1,y-19,3,9,'#ffe0a8');b(x+dx-3,y-16,7,3,'#ffefaf')
      }
      b(x-16,y+3,33,3,'#9e5029');b(x-13,y+6,2,3,'#653323');b(x+12,y+6,2,3,'#653323');
      for(let dx=-12;dx<=12;dx+=6){
        b(x+dx,y-1,2,5,'#f5dd9e');b(x+dx,y-3,2,2,'#ff9829');b(x+dx,y-4+Math.sin(t*9+dx),1,2,'#fff3aa')
      }
    }
  }
  function actor(p,x,y,b,t){
    const j=p.job;
    if(mode==='sect'&&focus?.id===p.team&&w.circles(focus).length){
      const camp=w.camp(p);
      if(camp){
        const c=camp==='掌门一脉'?'#ffe17b':factionColors[w.circles(focus).find(a=>a.leader===p.sideWith)?.slot||0];
        b(x-5,y-23,11,4,'#302038');b(x-4,y-22,9,2,c);
        if(p.uid===p.sideWith)b(x-1,y-25,3,7,c)
      }
    }
    if(p.action==='吞吐灵气'&&p.beast){
      for(let i=0;i<5;i++)b(x+Math.cos(i*5+t*2)*8,y-(t*9+i*3)%16,2,2,'#a2ffdf')
    }
    if(p.origin&&!mapArt.ready(mapArt.costume(p))){
      const c=p.root==='火'?'#ff9852':p.root==='水'?'#8fd8ff':'#fbdd74';
      for(const dir of [-1,1]){
        b(x+dir*4-1,y-19,3,4,'#322036');b(x+dir*5,y-21,2,4,c);b(x+dir*4,y-18,2,2,c)
      }
      for(let i=0;i<8;i++)b(x+(p.left?1:-1)*(4+i),y-7+Math.sin(i*.6+t*5)*2,2,3,c)
    }
    if(!active(p))return;
    if(p.molt||j?.shift||p.awakeUntil>w.time){
      const phase=(p.molt||j?.wait||28)/28;
      g.save();g.lineWidth=1;
      for(let i=0;i<3;i++){
        g.strokeStyle=['#84ffe6','#ffe395','#affff6'][i];
        g.beginPath();g.ellipse(x,y-9,11+phase*3,4+phase*2,i*1.05+t*.7,0,Math.PI*2);g.stroke()
      }
      g.restore();
      for(let i=0;i<9;i++)b(x+Math.sin(i*13+t*4)*10,y-(i*5+t*17)%28,2,2,'#fff4a9')
    }else if(j.demon){
      const a=Math.sin(t*5);
      oval(g,x,y,12,4,'#602242a6');
      for(let i=0;i<10;i++){
        const h=(t*16+i*7)%24;
        b(x+Math.sin(i*9+t)*10,y-h,3,5,i%2?'#a81251':'#612457')
      }
      const xx=x+7*a,yy=y-24+Math.sin(t*3)*2;
      oval(g,xx,yy,8,6,'#3c173b');b(xx-7,yy-7,2,5,'#8e2953');b(xx+5,yy-7,2,5,'#8e2953');
      for(const d of [-1,1]){b(xx+d*4-1,yy,3,2,'#ff315b');b(xx+d*3,yy,1,1,'#fff9a1')}
    }else if(j.comfort){
      const q=w.person(j.comfort);
      if(q&&dist(p,q)<10){
        g.save();g.strokeStyle='#6bffd0';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y-9);
        g.quadraticCurveTo(x,y-29,q.x*U,q.y*U-7);g.stroke();g.restore()
      }
    }else if(j.branch){
      const col=factionColors[w.circles(w.sect(p.team)).find(a=>a.leader===j.branch)?.slot||0];
      b(x-7,y-25,1,20,'#503231');b(x-8,y-26,3,2,'#ffe396');
      for(let i=0;i<10;i++)b(x-8-i,y-23+Math.sin(t*5+i*.6),1,9-i*.5,col)
    }else if(j.scheme==='掉包经卷'){
      const swap=j.wait?Math.cos(t*4):1;
      for(const d of [-1,1]){
        const xx=x+7*d*swap,yy=y-12+Math.sin(t*4)*4*d,col=d===1?'#b82c31':'#52409f';
        b(xx-3,yy-6,7,13,'#452133');b(xx-2,yy-5,5,11,d===1?'#ffdfa3':'#afedff');
        b(xx-3,yy-5,7,2,col);b(xx-3,yy+4,7,2,col);b(xx-2,yy-1,5,2,col);
        b(xx-1,yy,2,2,'#fff85f')
      }
    }else if(j.scheme==='矫令撤军'){
      const dx=x+(p.left?-8:8),dy=y-16+Math.sin(t*5);
      b(dx-1,dy-5,2,20,'#4d2d29');b(dx-5,dy-6,11,13,'#3a1e2d');b(dx-4,dy-5,9,11,'#be3122');
      for(let i=-3;i<=3;i++){
        b(dx+i,dy+i,1,2,'#ffe3a4');b(dx-i,dy+i,1,2,'#ffe3a4')
      }
      if(j.wait)for(let i=0;i<6;i++)b(dx-6+i*2,dy-5-(i*3+t*18)%10,1,2,'#ff8056')
    }else if(j.scheme==='暗破山防'){
      const u=j.x*U,v=j.y*U;
      oval(g,u,v,10,4,'#3e2246');b(u-5,v-10,10,10,'#53394c');b(u-4,v-11,8,2,'#d8b38a');
      for(let i=0;i<4;i++)b(u-2+(i%2)*2,v-8+i*2,2,2,'#ff7546');
      if(j.wait)for(let i=0;i<11;i++){
        const h=(t*18+i*9)%19;
        b(u+Math.cos(i*3+t)*6,v-h,2,4,h<9?'#ff513f':'#ffcf57')
      }
    }else if(j.scheme==='离间挚友'){
      for(let i=0;i<3;i++)b(x+5+i*3,y-13-i*2+Math.sin(t*5+i)*2,2,2,'#ff658a')
    }else if(j.scheme==='窃取法宝'||j.demand){
      const a=x+9*Math.sin(t*3);
      for(let i=-4;i<=4;i++)b(a-4+Math.abs(i),y-20+i,9-2*Math.abs(i),1,i<0?'#e8ffff':'#26dcfc');
      b(a-1,y-21,3,3,'#4672b5')
    }else if(j.plot||j.leverage){
      const dx=x+(p.left?9:-9),dy=y-14+Math.sin(t*5)*2;
      b(dx-5,dy-4,11,8,'#502238');b(dx-4,dy-3,9,6,'#ffe4ac');
      for(const sign of [-1,1])for(let n=1;n<=3;n++)b(dx+sign*n,dy-n,1,1,'#965036');
      b(dx-1,dy-1,3,3,'#ba2833');
      if(j.plot){
        for(let i=0;i<4;i++)b(x+Math.sin(t*5+i)*7,y-(t*9+i*6)%18,2,2,'#53246f')
      }
    }
  }
  return {active,council,actor}
})();
function plotInfo(p){
  const tags=[];
  if(p.origin)tags.push(p.origin+'化形'+(p.bondName?' · 旧主'+p.bondName:''));
  if(p.beast)tags.push(ranks[p.rank]+' · '+(p.molt?'化形劫 '+p.molt+'/28':p.uid%3?'吐纳 '+Math.floor(p.xp)+'/'+w.need(p):'凶兽'));
  const camp=w.camp(p),j=p.job;
  if(camp)tags.push(camp);
  if(j?.plot)tags.push((j.scheme||'盗丹嫁祸')+' · '+(w.person(j.plot)?.name||'目标已离开'));
  if(j?.branch)tags.push('开山同伴到场 '+w.people.filter(q=>q.job?.branch===j.branch&&q.hp>0&&dist(q,j)<=2).length+' 人 · 至少三人');
  if(j?.meeting)tags.push('密会到场 '+w.people.filter(q=>q.job?.meeting===j.meeting&&q.action==='派系密会').length+' 人');
  if(j?.comfort)tags.push('护持 · '+(w.person(j.comfort)?.name||'同门'));
  if(j?.shift)tags.push('助'+p.pet?.name+'化形 · '+(j.wait||0)+'/30');
  if(p.envy)tags.push('妒念 '+p.envy+'/6 · '+(p.rivalName||'同门'));
  if(p.proof&&p.proof.until>w.year&&w.person(p.proof.id)?.team===p.team)tags.push('掌握'+p.proof.name+'的'+(p.proof.scheme||'盗丹嫁祸')+'把柄，至'+p.proof.until+'年');
  if(p.pledgeUntil>w.year)tags.push('受制至'+p.pledgeUntil+'年');
  if(p.disgrace>w.year)tags.push('声望受损至'+p.disgrace+'年');
  return tags.length?'<p class="intent">'+tags.join('<br>')+'</p>':''
}
function plotBook(tab='派系'){
  if(typeof tab!=='string')tab='派系';
  if(mode!=='plot'){
    show('plot','宗门暗流');
    panel.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:170,easing:'ease-out'})
  }else{body.replaceChildren();body.scrollTop=0}
  const topics={
    派系:['结派','派系密会','分丹安抚','派系逼宫','派系蓄势','多派并立','携旗分家','分家立宗'],
    心魔:['妒生心魔','化解心魔','心魔出走','心魔结怨'],
    把柄:['掌握把柄','把柄拉拢','告发','盗丹嫁祸','密谋落空','窃取法宝','离间挚友','暗破山防','持证索宝','掉包经卷','矫令撤军','私开囚锁','劫囚败露'],
    化形:['妖兽化形','野兽化形','灵宠化形','化形受挫']
  };
  info('<div class="pages" style="grid-template-columns:repeat(4,1fr)" id="plotTabs"></div>');
  for(const key of Object.keys(topics))$('#plotTabs').appendChild(btn(key,()=>plotBook(key),key===tab?'primary':''));
  info('<div class="era"><small>灵历 '+w.year+' 年 · 累计</small><div class="lifeStats">'+topics[tab].map(k=>'<small>'+k+' <b>'+(w.records[k]||0)+'</b></small>').join('')+'</div></div>');
  const track=(p,text)=>{
    const b=btn(p.name+'<small>'+text+' ›</small>',()=>{center(p);scale=9;inspect(p);following=followAccess.enabled;details()},'row plotTrack');
    b.dataset.actor=p.uid
  };
  if(tab==='派系'){
    info('<p>紫、青、朱三色旗区分各派，金标为掌门一脉。分家时至少三人抵达新址才可开山。门人会因师承、亲友和旧怨站队，到场三人可要求分丹或推举领袖争掌。声望受损时争掌评分减六。</p>');
    const expeditions=w.people.filter(p=>p.job?.branch===p.uid);
    for(const p of expeditions)track(p,'分家领队 · '+p.action);
    for(const s of [...w.sects].sort((a,b)=>Number(b===focus)-Number(a===focus))){
      const circles=w.circles(s);
      if(!circles.length)continue;
      const chief=w.person(s.chief);
      info('<h3>'+s.name+' · '+circles.length+' 派</h3>');
      if(chief)track(chief,'掌门 · '+chief.action);
      for(const c of circles){
        const q=w.person(c.leader);
        const group=w.people.filter(p=>p.team===s.id&&p.sideWith===c.leader);
        info('<p style="color:'+factionColors[c.slot||0]+'">'+factionLabels[c.slot||0]+' · '+c.name+' '+group.length+' 人</p>');
        track(q,'领袖 · '+q.action);
        for(const p of group.filter(p=>p!==q).sort((a,b)=>Number(!!b.job?.meeting)-Number(!!a.job?.meeting)))track(p,p.action)
      }
    }
  }else{
    const entries={
      心魔:['同境受压或被后辈反超时妒念渐深。亲友赶到能护心，否则可能结怨、离宗投魔。',p=>p.job?.demon||p.job?.comfort||p.envy>=2],
      把柄:['双卷表示掉包，红令表示假传撤军，钥匙表示私放战俘。有人还会盗丹、窃宝、离间或破阵。目击者可以告发、索宝或逼人倒戈，妖修和护山长老看得更远。',p=>p.job?.pardon||p.job?.plot||p.job?.leverage||p.proof?.until>w.year&&w.person(p.proof.id)?.team===p.team||p.disgrace>w.year||p.pledgeUntil>w.year],
      化形:['部分野兽靠近灵脉会吐纳渡劫，三阶灵宠随主历练也能化形。妖修独立修行，旧主仍能得到它的支持。',p=>p.beast||p.origin||p.pet?.level===3]
    };
    const [help,filter]=entries[tab];info('<p>'+help+'</p>');
    const active=p=>tab==='把柄'?p.job?.pardon||p.job?.plot||p.job?.leverage:tab==='化形'?p.molt||p.job?.shift:p.job?.demon||p.job?.comfort;
    const list=w.people.filter(filter).sort((a,b)=>Number(!!active(b))-Number(!!active(a)));
    for(const p of list.slice(0,18))track(p,(p.origin||p.proof?.name||p.rivalName||affiliation(p))+' · '+p.action);
    if(!list.length)info('<small>目前无人，关闭面板继续推演。</small>')
  }
  info('<h3>近期行迹</h3>');
  for(const e of w.plotLog||[])if(topics[tab].includes(e.kind))btn('<b>'+e.year+'年</b>'+e.msg,()=>locate(e),'row');
  btn('返回山海志',journal)
}

;
'use strict';
// The overlay only samples the simulation. A redraw never advances or consumes qi.
const qiView=(()=>{
  const tray=document.getElementById('qiTray'),label=document.getElementById('qiReading');
  const tools=tray.querySelectorAll('[data-qi]');
  const layer=document.createElement('canvas');
  layer.width=qiCols;layer.height=qiRows;
  const ctx=layer.getContext('2d'),pixels=ctx.createImageData(qiCols,qiRows);
  const badges=[];
  let mark=null,brush=0,stamp=-1;
  function reading(a){
    const v=w.springs.find(v=>dist(v,a)<9);
    return '灵气 '+w.qiAt(a)+' / '+qiMax+'　'+(v?(v.dormant?'枯脉 ':'脉源 ')+w.sourceLevel(v)+'/'+deepReserve+' ':'野外')+'打坐 ×'+w.qiRate(a,!!v&&!v.dormant).toFixed(2)
  }
  function refreshLabel(){
    const str=brush===2?'帝流浆 · 点按或拖动，十二格内修为灌满':mark?reading(mark):'点地图'+(brush===1?'降下灵雨':brush===-1?'散去灵气':'探灵')+'　赤枯 · 青平 · 金盛';
    if(label.textContent!==str)label.textContent=str
  }
  function setBrush(n){
    brush=n;
    for(const b of tools)b.setAttribute('aria-pressed',Number(b.dataset.qi)===n);
    refreshLabel()
  }
  for(const b of tools)b.onclick=()=>setBrush(Number(b.dataset.qi));
  const flow=document.getElementById('qiFlow');
  function showFlow(){
    flow.textContent='扩散 · '+(w.dao.flow?'开':'关');
    flow.setAttribute('aria-pressed',w.dao.flow)
  }
  flow.onclick=()=>{
    w.setDaoLaw('flow',!w.dao.flow);showFlow();
    note(w.dao.flow?'灵气恢复流通':'各地灵气独立，灵脉仍会回气')
  };
  document.getElementById('qiExit').onclick=()=>select(0);
  return {
    get active(){return !tray.hidden},
    get painting(){return !tray.hidden&&brush===2},
    readout(a){return '<small>'+reading(a)+'</small>'},
    stop(){tray.hidden=true;mark=null;stamp=-1;badges.length=0;document.body.classList.remove('probing')},
    start(target){
      select(0);stamp=-1;tray.hidden=false;document.body.classList.add('probing');
      if(target){mark={x:target.x,y:target.y};center(mark)}
      setBrush(0);showFlow()
    },
    badgeAt(a){
      const x=X(a.x),y=Y(a.y);
      return badges.find(b=>Math.abs(x-b.x)<=21&&Math.abs(y-b.y)<=12)?.v||a
    },
    touch(a,drag=false){
      if(!drag)a=this.badgeAt(a);
      if(a.x<0||a.y<0||a.x>=W||a.y>=H)return;
      mark=a;
      if(brush===2){
        const n=w.floodQi(a);stamp=-1;
        if(!drag){tone(720);note('帝流浆 · '+n+' 人修为充盈，破境仍需过关')}
      }else if(brush){
        if(w.tendQi(mark,brush>0)){stamp=-1;tone(brush>0?590:310)}
        else note(brush>0?'此处灵气已满':'此处灵气已散尽')
      }
      refreshLabel()
    },
    draw(g){
      if(stamp!==w.time){
        stamp=w.time;
        for(let i=0;i<w.dao.qi.length;i++){
          const q=w.dao.qi[i],j=i*4,c=pixels.data;
          const low=Math.max(0,(90-q)/90),high=Math.max(0,Math.min(1,(q-140)/320));
          c[j]=15+235*(low+high);c[j+1]=142-82*low+90*high;
          c[j+2]=156-108*low-83*high;c[j+3]=86+127*(low+high)
        }
        ctx.putImageData(pixels,0,0);refreshLabel()
      }
      g.save();g.imageSmoothingEnabled=true;g.drawImage(layer,0,0,W*U,H*U);
      g.restore()
    },
    labels(g){
      badges.length=0;
      g.save();g.font='bold 13px sans-serif';g.textAlign='center';g.textBaseline='middle';
      if(mark){
        const m=qiPos(qiCell(mark)),s=qiSide*scale;
        g.strokeStyle='#123436';g.lineWidth=4;g.strokeRect(X(m.x)-s/2,Y(m.y)-s/2,s,s);
        g.strokeStyle='#fff7c6';g.lineWidth=2;g.strokeRect(X(m.x)-s/2,Y(m.y)-s/2,s,s)
      }
      const hud=mapLife.hudBounds();
      for(const v of w.springs){
        const x=X(v.x),y=Y(v.y)-Math.max(26,scale*6);
        if(hud.some(a=>Math.abs(x-a.x)<20+a.half&&y+15>a.top&&y-12<a.base))continue;
        if(x<19||x>width-19||y<16||y>height-14||badges.some(b=>Math.abs(b.x-x)<44&&Math.abs(b.y-y)<26))continue;
        badges.push({x,y,v});
        const q=w.qiAt(v),color=v.dormant||q<60?'#ff9172':q>=320?'#ffe27f':'#90ffe5';
        g.fillStyle='#0b323bf5';g.lineWidth=1.5;g.strokeStyle=color;
        drawLabelBox(g,x-19,y-11,38,21,6);
        g.fillStyle=color;g.fillText(v.dormant?'枯':String(q),x,y);
        g.beginPath();g.moveTo(x-4,y+10);g.lineTo(x,y+15);g.lineTo(x+4,y+10);g.fill()
      }
      g.restore()
    }
  }
})();

function daoLaws(){
  function choices(key,title,values,names){
    const field=document.createElement('div');field.className='law dao-'+key;field.dataset.law=key;
    const label=document.createElement('label');label.textContent=title;field.append(label);
    const buttons=values.map((value,i)=>{
      const b=document.createElement('button');b.textContent=names[i];
      b.setAttribute('aria-label',title+' '+names[i]);
      b.onclick=()=>{w.setDaoLaw(key,value);update();tone(480)};
      field.append(b);return b
    });
    function update(){
      buttons.forEach((b,i)=>{
        const on=values[i]===w.dao[key];
        b.setAttribute('aria-pressed',on);b.classList.toggle('primary',on)
      })
    }
    update();body.append(field)
  }
  choices('flow','灵气扩散',[true,false],['相邻流通','各地独立']);
  btn('仙帝名额 · 不限',()=>rivalView.law(lawPage)).id='throneLaw';
  choices('limit','化神名额',limits,['不限',...limits.slice(1).map(n=>n+' 席')]);
  info('<small>关闭扩散后，灵脉仍会回气。名额只限制新的化神，已有修士保留境界。满额时元婴保留修为，待化神晋入炼虚或陨落再渡劫。</small>')
}
function daoBook(tab=0,state={}){
  show('dao','山海志 · 修行');
  const bar=document.createElement('div');bar.className='pages daoPages';bar.id='daoTabs';
  ['灵气图','功法谱','化神榜','魂修录','山海志'].forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;
    b.onclick=i===4?journal:()=>daoBook(i);b.classList.toggle('primary',i===tab);bar.append(b)
  });
  body.append(bar);
  if(tab===3){soulView.directory(state.filter,state.query,state.scroll,state.limit);return}
  if(tab===1){
    info('<p>金丹起可作注续写，至多三篇。每篇可收录一招，定本保留最近两招。点开可查作者和持卷人。</p>');
    volumeRows();return
  }
  if(tab===2){
    const seats=w.people.filter(p=>!p.beast&&p.hp>0&&!p.ascended&&p.rank===5);
    const next=w.people.filter(p=>!p.beast&&p.hp>0&&p.rank===4)
      .sort((a,b)=>b.xp/w.need(b)-a.xp/w.need(a));
    info('<div class="era"><b>在世化神 '+seats.length+' / '+(w.dao.limit||'不限')+'</b><p>化神晋入炼虚或陨落后腾出名额。已满时元婴保留修为，空位由最先渡劫成功者取得。</p></div>');
    ascendView.entry();
    btn('调整名额 · 天地法则',lawPage);
    for(const p of seats)personRow(p,p.action);
    info('<h3>元婴修士 · '+next.length+'</h3>');
    for(const p of next)personRow(p,(w.summitFull(p)&&p.waitingSince?'候位自 '+p.waitingSince+' 年':p.action)+' · 修为 '+Math.min(100,Math.floor(100*p.xp/w.need(p)))+'%');
    if(!next.length)info('<p>尚无人修至元婴。</p>');
    return
  }
  info('<div class="era"><b>灵脉 '+w.springs.length+' 处　'+(w.dao.flow?'灵气流通':'各地独立')+'</b><p>灵脉每季回气，修士和妖兽共享当地灵气。多人聚集会减慢修炼，筑基以上修士陨落会反哺周围。</p></div>');
  btn('打开灵气图 · 探灵、降灵雨、散灵',()=>qiView.start(),'primary').id='probeQi';
  btn('调整灵气扩散和化神名额',lawPage);
  info('<small>赤色枯竭，青色平稳，金色充盈。修士遇到枯竭的灵脉会寻找附近可用的灵脉。点下方条目可前往。</small>');
  for(const v of [...w.springs].sort((a,b)=>w.qiAt(b)-w.qiAt(a))){
    const region=['西北','北境','东北','西境','中洲','东境','西南','南境','东南'][Math.floor(v.y*3/H)*3+Math.floor(v.x*3/W)];
    btn(region+' · '+w.springName(v)+'<small>'+(v.dormant?'枯脉 '+w.sourceLevel(v)+'/180':'灵气 '+w.qiAt(v)+' / '+qiMax)+' · ×'+w.qiRate(v,!v.dormant).toFixed(2)+'</small>',()=>qiView.start(v),'row')
  }
  if(w.dao.returns.length){
    info('<h3>灵归天地 · 近期金丹以上</h3>');
    for(const e of w.dao.returns)btn(e.year+'年 · '+e.name+'<small>'+ranks[e.rank]+' · 周围共 +'+e.gain+'</small>',()=>qiView.start(e),'row')
  }
}
function volumeEffect(v){
  const [,label,per]=commentaries[v.element];
  return label+' +'+Number((per*v.authors.length).toFixed(2))+(v.element==='木'?'':'%')
}
function volumeRows(recipient){
  const rows=w.volumeList().filter(({v})=>!recipient||w.edition(recipient)?.id!==v.id);
  if(!rows.length){
    info('<p>'+(recipient?'暂无其他可赐注本。':'暂无存世注本，等待金丹修士著经。')+'</p>');return
  }
  const input=document.createElement('input'),list=document.createElement('div');
  input.type='search';input.placeholder='搜功法、术法、心诀、人名或宗门';input.setAttribute('aria-label','搜索注本');
  const indexed=rows.map(({v,owners,shelves})=>({
    v,owners,shelves,text:[w.volumeTitle(v),v.element,volumeEffect(v),soulView.folioNames(v),
      ...v.authors.map(a=>a.name),...owners.map(p=>p.name),...shelves.map(s=>s.name)].join(' ')
  }));
  body.append(input,list);
  function search(){
    const query=input.value.trim(),found=query?indexed.filter(row=>row.text.includes(query)):indexed;
    list.replaceChildren();
    if(!found.length){list.textContent='未找到匹配的注本';return}
    let offset=0;
    function more(){
      const end=Math.min(offset+16,found.length);
      for(;offset<end;offset++){
        const {v,owners,shelves}=found[offset];
        const arts=soulView.folioNames(v);
        const label=w.volumeTitle(v)+'<small>'+w.volumeAuthor(v)+' · '+owners.length+' 人持有　'+volumeEffect(v)+'</small>'+
          (arts?'<small class="folioText">卷中术　'+arts+'</small>':'')+
          (shelves.length?'<small>藏于'+shelves.map(s=>s.name).join('、')+'</small>':'');
        const row=btn(label,()=>volumePage(v,owners,recipient),'volumeRow');
        row.dataset.edition=v.id;list.append(row)
      }
      if(offset<found.length){
        const next=btn('继续查看 · 余 '+(found.length-offset)+' 卷',()=>{next.remove();more()});
        list.append(next)
      }
    }
    more()
  }
  input.oninput=search;search()
}
function volumePage(v,owners,recipient){
  show('volume',w.volumeTitle(v));
  const kept=w.folios(v);
  if(v.seal)info('<p class="intent">'+v.seal.year+' 年 · '+v.seal.name+'留仙篆「'+w.powerRule(v.seal.rank).name+'」<br>主修至'+ranks[Math.max(6,v.seal.rank-2)]+'可用，改修他卷后按本身境界重算。</p>');
  info('<div class="era"><b>'+v.element+'系注解 · '+volumeEffect(v)+'</b><p>原功法 · '+books[v.book].text+'</p>'+
    v.authors.map((a,i)=>'<p>'+a.year+'年　'+a.name+'　'+['初注','再编','定本'][i]+
      (a.art?'<small>'+w.artTitle(a)+(kept.includes(a)?' · 在卷':' · 仅留旧版')+'</small>':'')+'</p>').join('')+'</div>');
  if(!recipient)for(const a of kept)if(a.branch)
    btn('术法树 · '+w.artTitle(a),()=>spiritView.tree(null,a.art));
  if(recipient){
    const old=w.edition(recipient);
    const prior=old?'《'+w.volumeTitle(old)+'》 · '+volumeEffect(old):books[recipient.book]?.name||'尚无主修';
    info('<p>'+recipient.name+'现有功法　'+prior+'</p><small>赐卷后主修改为上方功法。旧功法若不同会转为兼修，旧注解不再生效。</small>');
    btn('确认赐卷给'+recipient.name,()=>{
      const ok=w.grantVolume(recipient,v.id);
      biography(recipient);note(ok?'已赐《'+w.volumeTitle(v)+'》':'此卷暂时无法传授')
    },'primary').id='grantVolume';
    btn('返回选卷',()=>chooseVolume(recipient))
  }else btn('返回功法谱',()=>daoBook(1));
  for(const s of w.sects)if(!s.ruin&&s.copies?.[v.book]?.id===v.id){
    btn(s.name+' · 查看宗门藏本',()=>courtBook('遗库',s),'shelfLink')
  }
  info('<h3>持卷人 · '+owners.length+'</h3>');
  if(!owners.length)info('<small>暂无在世传人，宗门仍保存着可供研习的抄本。</small>');
  for(const p of owners)personRow(p,affiliation(p))
}
function chooseVolume(p){
  show('volumes','赐卷 · '+p.name);
  btn('返回人物志',()=>biography(p));
  info('<p>选一部存世注本，核对效果后再赐予。原持卷人仍保留抄本。</p>');
  volumeRows(p)
}
function volumeCard(p){
  const v=w.edition(p);
  if(v)btn(w.volumeTitle(v)+'<small>'+volumeEffect(v)+' · 查看传承</small>',()=>volumePage(v,w.volumeList().find(row=>row.v.id===v.id).owners),'volumeRow');
  btn('赐卷 · 选择存世注本',()=>chooseVolume(p)).id='giveVolume'
}

;
'use strict';
// This view shares the atlas panel and its pause, close, and navigation rules.
const soulView=(()=>{
  const hues=['#75e3d5','#a6b9ff','#f4cd72','#f49f91'];
  const icon='<svg class="soulIcon" viewBox="0 0 42 42" aria-hidden="true">'+
    '<circle cx="21" cy="21" r="18" fill="#0d333a" stroke="#89d7c1"/>'+
    '<path fill="#5fbcbb" d="M22 5v6l-4 4-3 6 1 4-6-4 1 6 4 5 5 2 7-2 5-7-1-8-4 5 1-7z"/>'+
    '<path fill="#d5ffdc" d="m22 16-5 10 2 5 5 1 4-5-3-5-1 3z"/>'+
    '<path fill="#ffdd88" d="M9 10h2v5H9zm-2 2h6v1H7zm25 0h2v3h-2zm-1 1h4v1h-4z"/></svg>';
  function folioNames(v){return [...w.folios(v).map(a=>w.artTitle(a)),v?.seal?'仙篆·'+w.powerRule(v.seal.rank).name:''].filter(Boolean).join('、')}
  function caption(p){
    const m=w.mindInfo(p),main=w.bloodSources(p)[0];
    return m.name+' · 元神 '+m.points+'/'+m.max+'　'+bloodlines[p.blood]+' '+main.share+'%'
  }
  function tabBar(labels,selected,onSelect,cls){
    const bar=document.createElement('div');bar.className=cls;
    labels.forEach((label,i)=>{
      const el=document.createElement('button');
      el.textContent=label;el.classList.toggle('primary',i===selected);
      el.setAttribute('aria-pressed',i===selected);
      el.onclick=()=>{if(i!==selected)onSelect(i)};bar.append(el)
    });
    body.append(bar);return bar
  }
  function entry(p){
    const el=btn(icon+'<span>元神 · 血脉 · 卷中术<small>'+caption(p)+'</small></span><i>›</i>',
      ()=>open(p),'soulLink');
    el.id='soulEntry'
  }
  function directory(filter=0,query='',scroll=0,limit=16){
    const people=w.people.filter(p=>!p.beast&&w.person(p.uid)===p);
    const mixed=p=>p.lines?.length>1;
    const unread=p=>!p.home&&p.rank&&w.folios(w.edition(p)).some(a=>!p.arts?.some(b=>b.kind===a.art));
    const known=people.filter(p=>p.mind?.level).length;
    const signs=people.filter(p=>p.mind?.sealed).length;
    const waiting=w.souls.filter(s=>s.sealed).length;
    info('<div class="soulHero"><div class="soulCap">'+icon+'<div><strong>魂修 '+known+' 人</strong>'+
      '<small>多脉 '+people.filter(mixed).length+' 人　持印 '+signs+' 人'+(waiting?'　待转世 '+waiting+' 人':'')+'</small></div></div>'+
      '<p>凡人也能修魂。凝神可悟术，守真能护心，明心可结轮回印。</p></div>');
    const bar=tabBar(['全部','多脉','待悟术','轮回印'],filter,i=>{
      const input=$('#soulSearch');daoBook(3,{filter:i,query:input.value})
    },'actions soulFilters');
    bar.id='soulFilters';
    info('<input id="soulSearch" type="search" aria-label="查找魂修者" placeholder="搜姓名、前世、祖脉或术法">');
    const field=$('#soulSearch'),list=document.createElement('div');
    field.value=query;body.append(list);
    const pool=people.filter([()=>true,mixed,unread,p=>p.mind?.sealed||p.mind?.returned][filter])
      .sort((a,b)=>(b.mind?.level||0)-(a.mind?.level||0)||(b.mind?.points||0)-(a.mind?.points||0)||a.uid-b.uid);
    function render(offset=0){
      const name=field.value.trim();
      const found=!name?pool:pool.filter(p=>[p.name,p.previous,folioNames(w.edition(p)),
        ...w.bloodSources(p).map(l=>(l.name||'')+bloodlines[l.kind])].join(' ').includes(name));
      if(!offset){
        list.replaceChildren();
        if(filter===3)for(const s of w.souls){
          if(!s.sealed||name&&!s.name.includes(name))continue;
          const row=document.createElement('div');row.className='soulBranch';row.dataset.awaiting=s.soul;
          const when=s.year>w.year?'最早于 '+s.year+' 年转世':w.people.length>=w.growthLimit?'等待本界空位':'等待来年投生';
          row.innerHTML='<b>'+s.name+' · 魂入轮回</b><small>'+when+'，可用前世姓名查找新身。</small>';
          list.append(row)
        }
      }
      if(!found.length){
        if(list.children.length)return;
        const empty=document.createElement('p');
        empty.textContent=name?'没有找到符合条件的人。':[
          '此界尚无人烟。','双亲血脉不同时，子女可能承继多脉。','尚无人持有带着未学术法的注本。可在人物页赐卷。','修至明心并积攒 '+mindCost.seal+' 点元神后，可为此人结印。'
        ][filter];list.append(empty);return
      }
      const end=Math.min(offset+limit,found.length);
      for(const p of found.slice(offset,end)){
        const m=w.mindInfo(p);
        const label=filter===3&&p.mind.returned?'前世 '+p.previous+' · '+p.mind.returned+'年转世'+(m.sealed?' · 再结印':''):
          filter===1?w.bloodSources(p).map(l=>bloodlines[l.kind]+l.share+'%').join(' '):
          filter===2?folioNames(p.volume):m.name+' · '+m.points+'/'+m.max+(m.sealed?' · 有印':'');
        const el=btn('<span>'+p.name+'<small>'+ranks[p.rank]+' · '+p.age+'岁</small></span><span>'+label+'</span>',()=>{
          const old=body.scrollTop,count=list.querySelectorAll('[data-soul-id]').length;
          open(p,filter===1?1:filter===2?2:0,()=>daoBook(3,{filter,query:name,scroll:old,limit:count}))
        },'soulRow');
        el.dataset.soulId=p.uid;list.append(el)
      }
      if(end<found.length){
        const more=btn('继续查看 · 余 '+(found.length-end)+' 人',()=>{more.remove();render(end)});
        list.append(more)
      }
    }
    field.oninput=()=>render();render();body.scrollTop=scroll
  }
  function lineIndex(query='',scroll=0,limit=16){
    show('lines','化神祖脉');
    btn('返回百家谱',lineages);
    const rows=w.ancestralLines();
    if(!rows.length){
      info('<p>此界尚无存世祖脉。修士渡劫至化神时可自立一脉，此后出生的子女能将它传到别姓人家。</p>');return
    }
    info('<p>存世 '+rows.length+' 支。按在世传人数排列，人数不含立脉者。一人可以承继数支祖脉。</p>'+
      '<input id="lineSearch" type="search" aria-label="查找祖脉" placeholder="搜立脉者、传人或血脉特性">');
    const field=$('#lineSearch'),list=document.createElement('div');
    field.value=query;body.append(list);
    function search(){
      const q=field.value.trim();
      const found=rows.filter(r=>!q||r.name.includes(q)||r.crest&&('帝脉'+w.powerRule(r.crest.rank).name).includes(q)||bloodlines[r.kind].includes(q)||r.heirs.some(h=>h.p.name.includes(q)));
      list.replaceChildren();
      if(!found.length){list.textContent='未找到仍有人承继的祖脉。';return}
      let offset=0;
      function more(){
        const end=Math.min(offset+limit,found.length);
        for(;offset<end;offset++){
          const r=found[offset];
          const row=btn('<span>'+(r.crest?'帝脉 · ':'')+r.name+'<small>'+r.year+'年 · '+bloodlines[r.kind]+'</small></span>'+
            '<span>'+r.heirs.length+' 位传人<small>'+(r.founder?'立脉者在世':'立脉者已离开人间')+'</small></span>',()=>{
            const top=body.scrollTop;
            linePage(r.id,()=>lineIndex(q,top,offset))
          },'soulRow');
          row.dataset.founder=r.id;list.append(row)
        }
        if(offset<found.length){
          const next=btn('继续查看 · 余 '+(found.length-offset)+' 支',()=>{next.remove();more()});
          list.append(next)
        }
      }
      more()
    }
    field.oninput=search;search();body.scrollTop=scroll
  }
  function linePage(id,back,scroll=0){
    const line=w.ancestralLines().find(r=>r.id===id);
    if(!line){lineIndex();return}
    show('branch',line.name+' · '+bloodlines[line.kind]);
    btn('返回祖脉名录',back||(()=>lineIndex()));
    const clans=[...new Set(line.heirs.map(h=>h.p.clan))];
    const main=line.heirs.filter(h=>h.main).length;
    const status=main?'其中 '+main+' 人以此为主脉。':'传人都以此为支脉。点选传人可引脉修炼。';
    info('<div class="soulHero"><strong>'+line.year+' 年立脉</strong><p>'+
      (clans.length?clans.join('氏、')+'氏共 '+line.heirs.length+' 位传人。'+status:'尚无在世传人。')+
      '</p><small>主脉特性 · '+bloodText[line.kind]+'</small></div>');
    if(line.crest)info('<p class="intent">'+line.crest.year+' 年帝脉留真 · '+w.powerRule(line.crest.rank).name+'<br>以此为主脉且占比至少五成的传人，从化神起可用。</p>');
    function member(p,detail){
      const el=btn('<span>'+p.name+'<small>'+ranks[p.rank]+' · '+p.age+'岁</small></span><span>'+detail+(p.lineAim===id?' · 修炼中':'')+'</span>',()=>{
        const top=body.scrollTop;
        open(p,1,()=>linePage(id,back,top),'返回此支祖脉')
      },'soulRow');
      el.dataset.member=p.uid
    }
    if(line.founder)member(line.founder,'立脉者');
    for(const h of line.heirs)member(h.p,(h.main?'主脉':'支脉')+' · '+h.share+'%');
    body.scrollTop=scroll
  }
  function open(p,tab=0,back,returnLabel='返回魂修录'){
    if(w.person(p.uid)!==p){daoBook(3);return}
    show('soul',p.name+' · '+ranks[p.rank]);
    const change=i=>open(p,i,back,returnLabel),again=()=>change(tab);
    tabBar(['元神','血脉','卷中术'],tab,change,'pages soulTabs');
    const m=w.mindInfo(p);
    info('<div class="soulHero"><div class="soulCap">'+icon+'<div><strong>'+m.name+(m.sealed?' · 已结轮回印':'')+'</strong>'+
      '<small>元神 '+m.points+' / '+m.max+'　'+(p.previous?'前世 '+p.previous:affiliation(p))+'</small></div></div>'+
      '<progress aria-label="元神" max="'+m.max+'" value="'+m.points+'"></progress></div>');
    if(tab===0)mind(p,m,again);
    else if(tab===1)blood(p,again);
    else folios(p,again);
    const footer=document.createElement('div');footer.className='actions';
    footer.append(btn(back?returnLabel:'返回人物志',back||(()=>biography(p))));
    footer.append(btn(back?'查看人物志':'查看魂修录',back?()=>biography(p):()=>daoBook(3)));
    body.append(footer)
  }
  function ask(p,action,title,summary,again){
    const choice=w.mindChoice(p,action);
    if(!choice.ok){again();note(choice.reason);return}
    show('soulConfirm',title);
    info('<div class="soulHero"><strong>'+p.name+'</strong><p>'+summary+'</p>'+
      '<b>元神 '+p.mind.points+' → '+(p.mind.points-choice.cost)+'</b></div>');
    btn('确认'+title,()=>{
      const done=w.invokeMind(p,action);again();
      if(done){tone(604);note(p.name+'已'+title)}
      else note('状态已变化，未消耗元神')
    },'primary').id='confirmMind';
    btn('取消',again).id='cancelMind'
  }
  function actionButton(p,action,title,detail,again){
    const choice=w.mindChoice(p,action);
    const label=title+' · '+(choice.ok?'耗 '+choice.cost+' 元神':choice.reason);
    const b=btn(label,()=>ask(p,action,title,detail,again),choice.ok?'primary':'');
    b.disabled=!choice.ok;b.dataset.pathAction=action.type;
    return b
  }
  function mind(p,m,again){
    const check=w.mindCycle(p,w.year+Math.max(1,12-p.age));
    const armed=m.level>=2&&m.points>=mindCost.ward;
    info('<div class="soulTrack">'+soulSteps.map((s,i)=>'<span class="'+(i===m.level?'here':i<m.level?'past':'')+'">'+s.name+'</span>').join('')+'</div>');
    const regen=p.job?.captive?'恢复自由后可继续养神。':p.age<12?'年满十二后开始养神。':'每年自然恢复 '+w.mindRegen(p)+' 点。';
    info('<p>'+regen+(m.next?'修至 '+m.need+' 点可冲击'+m.next+(p.job?.captive?'。':'，下次契机在 '+check+' 年。'):'已到最高魂境。')+'</p>');
    info('<small>静坐或闭关每季至多再得 1 点。击败修士可收拢其七成剩余元神，至多恢复至上限。施法另外消耗灵息。</small>');
    info('<h3>护心 · '+(armed?'可以发动':m.level>=2?'元神不足':'守真解锁')+'</h3><p>'+
      '无人护持且心魔即将发作，或遭人夺舍时，'+soulSteps.slice(Math.max(2,m.level)).map(s=>s.name+'有 '+Math.round(s.ward*100)+'%').join('，')+
      ' 的机会抵御。成功消耗 '+mindCost.ward+' 点。</p>');
    info('<h3>轮回印</h3><small>结印后免遭夺舍，陨落时放弃夺舍，带着当前魂境重生。登仙后仍留世修行。</small>');
    if(p.mind?.returned)info('<p>'+p.mind.returned+' 年凭印转世，前世为'+p.previous+'。</p>');
    if(!m.sealed)actionButton(p,{type:'seal'},'结轮回印','此印只能护住一次轮回。转世后保留魂境，元神从零积累，肉身血脉来自新双亲。',again);
    else info('<p><b>轮回印已生效</b>　转世后印记消散。</p>')
  }
  function blood(p,again){
    const lines=w.bloodSources(p),target=p.lineAim??lines[0].id;
    info('<h3>主脉 · '+bloodlines[p.blood]+'　'+lines[0].share+'%</h3>'+
      '<div class="lineMeter" aria-hidden="true">'+lines.map(l=>'<i style="width:'+l.share+'%;background:'+hues[l.kind]+'"></i>').join('')+'</div>'+
      '<p>'+bloodText[p.blood]+'。'+(w.ancestryRegen(p)?'血脉每年额外恢复 '+w.ancestryRegen(p)+' 点元神。':'主脉到七成五后，每年额外恢复元神。')+'</p>');
    if(p.parentName)info('<small>亲代　'+[p.parentName,p.secondName].filter(Boolean).join('、')+'</small>');
    const multi=lines.length>1;
    if(multi)info('<small>只有占比最高的一脉提供特性。每年可引脉一次。'+(p.lineAim!=null?'祭祖时继续强化已选的血脉。':'尚未选定时，祭祖者可耗 '+mindCost.focus+' 点元神转修祖脉。')+'</small>');
    else info('<small>此身只承一脉。不同血脉的双亲可将两支传给后人，修至化神可自立祖脉。</small>');
    for(const l of lines){
      const label=(l.name?l.name+' · ':'')+bloodlines[l.kind];
      const active=target===l.id;
      info('<div class="soulBranch"><div class="soulLine"><b style="color:'+hues[l.kind]+'">'+label+'</b><b>'+l.share+'%</b></div>'+
        '<small>'+(l.name?l.year+'年立脉　':'')+bloodText[l.kind]+(multi&&active?'　· 正在修炼':'')+'</small></div>');
      if(l.name)btn('查看'+l.name+'一脉的传人',()=>linePage(l.id));
      if(multi&&!active){
        const button=actionButton(p,{type:'focus',id:l.id},'引脉',
          '转修'+label+'。'+(l.share>=75?'此脉已达七成五，停止提升其他血脉。':
          '占比立即由 '+l.share+'% 升至 '+Math.min(l.share+12,75)+'%，随后逐年提升至 75%。')+
          (l===lines[0]?'当前主脉特性保持不变。':'超过原主脉后，生效的特性改为'+bloodText[l.kind]+'。'),again);
        button.dataset.lineId=l.id
      }
    }
  }
  function folios(p,again){
    const v=w.edition(p),pages=w.folios(v);
    const arts=p.arts||[],cap=w.capacity(p);
    info('<h3>已习术法 · '+arts.length+' / '+cap+'</h3><p>'+(arts.length?arts.map(a=>w.artTitle(a)+' · '+artStages[a.stage]).join('　'):'尚未习得术法')+'</p>');
    if(v)info('<h3>'+w.volumeTitle(v)+'</h3>');
    if(pages.length)info('<small>有空位时，打坐可自行领悟。也可耗 '+mindCost.study+' 点元神即刻参悟。术位已满时须先指定要替换的一招。</small>');
    else info('<p>'+(v?'这部注本还没记下术法。':'此人尚无主修注本。')+'执笔人续写功法时，可以把自己练过的术法留给传人。</p>');
    for(const a of pages){
      const spell=spells[a.art],known=arts.some(b=>b.kind===a.art);
      info('<div class="soulBranch"><div class="soulLine"><b>'+w.artTitle(a)+'</b><small>'+a.name+' · '+a.year+'年</small></div>'+
        '<small>'+spell.text+'，克'+spell.beat+'。'+(known?'已习得。':'')+'</small></div>');
      if(known)continue;
      const action={type:'study',volume:v.id,art:a.art};
      if(!cap||arts.length<cap){
        const b=actionButton(p,action,'参悟'+spell.name,'将从'+a.name+'的注解中习得'+spell.name+'，从初悟开始修炼。',again);
        b.dataset.art=a.art
      }else{
        const test=w.mindChoice(p,{...action,replace:arts[0].kind});
        const b=btn(test.ok?'参悟'+spell.name+' · 选择替换术法':test.reason,()=>{
          show('soulSwap','参悟'+spell.name);
          info('<p>现有术位已满。选一招查看替换结果。</p>');
          for(const old of arts){
            const name=w.artTitle(old);
            const swap=actionButton(p,{...action,replace:old.kind},'替换'+name,
              '将遗忘'+name+'（'+artStages[old.stage]+'，出手 '+old.casts+' 次），熟练度和分支心得随之消失。新术法'+spell.name+'从初悟开始。',again);
            swap.dataset.replace=old.kind
          }
          btn('取消',again)
        },test.ok?'primary':'');
        b.disabled=!test.ok;b.dataset.swap=a.art
      }
    }
    if(v&&p.team&&!p.home&&!p.job?.captive){
      const s=w.sect(p.team),reason=w.copyStatus(p);
      const order=btn(reason?'宗门抄录 · '+reason:'送往'+s.name+'抄录',()=>{
        show('copyVolume','携卷入阁');
        const former=s.copies?.[v.book];
        info('<div class="soulHero"><strong>'+w.volumeTitle(v)+'</strong>'+
          '<p>'+p.name+'将亲自到'+s.name+(s.stage?'藏书阁':'旧书案')+'抄录 '+w.studyTicks(s)+' 刻'+
          '。抄成后，本人仍持原卷，门人可研习副本。途中失卷、离宗或遇险可能中断。</p>'+
          (former?'<p>抄成后替换阁内《'+w.volumeTitle(former)+'》。</p>':'')+
          '<small>宗门每六年可安排一次抄录。</small></div>');
        btn('确认抄录并跟随',()=>{
          if(!w.requestCopy(p,v.id)){again();note('抄录条件已变化，或道路不通');return}
          center(p);inspect(p);following=followAccess.enabled;details();tone(592)
        },'primary').id='confirmCopy';
        btn('取消',again)
      });
      order.disabled=!!reason;order.id='copyFolio';
      if(s.copies)btn('查看'+s.name+'藏本',()=>courtBook('遗库',s))
    }
    if(!p.home&&!p.job?.captive)btn('前往赐卷',()=>chooseVolume(p))
  }
  return {entry,open,directory,folioNames,lineIndex,linePage}
})();

;
'use strict';
// Inspect the same people, jobs and items the simulation owns. Page/filter state
// is kept in these closures, outside the save and the random stream.
const forgeView=(()=>{
  const colors={金:'#ffdc8a',木:'#84eab4',水:'#89d9ff',火:'#ff9b82',土:'#dbb3ff'};
  const rune=k=>'<span class="rune" style="--kind:'+colors[k]+'">'+k+'</span>';
  const named=k=>rune(k)+' '+spells[k].name;
  const artLabel=a=>a?spells[a.kind].name:'未铭术';
  const rank=p=>p.home?'村民':ranks[p.rank];
  const title=item=>w.relicName(item)+' · '+item.level+'品';
  const sigilText=item=>item.sigil?'刻有'+artLabel(item.sigil):item.type===3?'空镜 · 身陨可留术':'尚可铭术';
  const image=(shape,tint='#ffdc87')=>'<svg class="relicGlyph" viewBox="0 0 40 40" fill="none" aria-hidden="true" style="color:'+tint+'">'+
    '<path d="M20 1 36 10 36 30 20 39 4 30 4 10Z" fill="#132e33" stroke="currentColor" stroke-opacity=".7"/>'+
    '<path d="M20 4 33 12 33 28 20 36 7 28 7 12Z" stroke="currentColor" opacity=".22"/>'+
    '<g stroke-linecap="round" stroke-linejoin="round">'+shape+'</g></svg>';
  const icons=[
    '<circle cx="20" cy="20" r="10" fill="#176864" stroke="#97f9d6" stroke-width="2"/><path fill="#57d9c3" d="M12 21Q22 23 26 13Q31 25 19 28Z"/><circle fill="#eaffdc" cx="16" cy="16" r="2.7"/><ellipse cx="20" cy="20" rx="15" ry="4" transform="rotate(-30 20 20)" stroke="#ffdf80"/>',
    '<path fill="#9c3b2f" stroke="#ffcd68" d="M9 24h22v6H9zM11 24l1-4h16l1 4zm9-3c-10 0-9-8-4-8 0 5 6 4 3-2l3-4c0 6 8 7 3 13z"/><path fill="#ffb24c" d="M12 21h16v3H12zm5-3 4-4 1 5z"/><path stroke="#f9975b" d="M11 27h6m3 0h2m3 0h4"/>',
    '<path d="M17 12v-2a3 3 0 0 1 6 0v2" stroke="#ffc374" stroke-width="2"/><path fill="#995336" stroke="#ffda8b" d="M10 29l3-5V15l3-3h8l3 3v9l3 5z"/><path d="M13 17h14M13 24h14M17 14v9m6-9v9M10 28h20" stroke="#ffc35e" stroke-width="2"/><path fill="#fff3ac" d="M20 17l3 4-3 3-3-3z"/>',
    '<path d="M20 23v8" stroke="#ffbf72" stroke-width="4"/><circle cx="20" cy="17" r="10" fill="#705834" stroke="#ffdc87" stroke-width="2"/><circle cx="20" cy="17" r="7.5" fill="#569cab" stroke="#5a3925"/><path d="M14 19l8-8m-5 11 8-8" stroke="#e4ffe9" stroke-width="2"/><path d="M18 31h4" stroke="#fff09a" stroke-width="2"/>'
  ];
  const icon=a=>image(icons[a.type],colors[a.sigil?.kind]);
  const flame=image('<path d="M10 23q0-5 5-10l2 5q6-4 3-11 7 3 7 11l3-2q3 15-10 15-10 0-10-8" fill="#ff9248"/><path d="M15 25l6-7 1 5 3-2q1 9-5 9-5 0-5-5" fill="#ffef96"/>');
  function wheel(p){
    const v=w.rootParts(p),order=['金','水','木','火','土'];
    const coord=(i,r)=>[64+Math.sin(i*Math.PI*.4)*r,64-Math.cos(i*Math.PI*.4)*r];
    const points=(ids,r)=>ids.map(i=>coord(i,typeof r==='function'?r(i):r).join(',')).join(' ');
    const all=[0,1,2,3,4],c=colors[p.root];
    return '<svg class="fiveWheel" viewBox="0 0 128 128" aria-hidden="true">'+
      '<circle cx="64" cy="64" r="52" fill="#0a2c32" stroke="#ffe196" stroke-opacity=".46"/>'+
      '<polygon points="'+points(all,46)+'" fill="none" stroke="#7db5a5"/>'+
      '<polygon points="'+points([0,2,4,1,3],46)+'" fill="none" stroke="#82a9a5" opacity=".5"/>'+
      '<polygon points="'+points(all,i=>9+37*Math.sqrt(v[elementOrder.indexOf(order[i])]/100))+'" fill="'+c+'" fill-opacity=".4" stroke="'+c+'" stroke-width="2"/>'+
      order.map((k,i)=>{
        const [x,y]=coord(i,48);
        return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="#14363c" stroke="'+colors[k]+'"/>'+
          '<text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="'+colors[k]+'" font-size="15" font-weight="bold">'+k+'</text>'
      }).join('')+'<circle cx="64" cy="64" r="5" fill="'+c+'"/></svg>'
  }
  function tabsFor(id,labels,active,select){
    const bar=document.createElement('div');bar.className='actions smithTabs';bar.id=id;
    labels.forEach((label,i)=>{
      const b=btn(label,()=>{if(active!==i)select(i)},active===i?'primary':'');
      b.setAttribute('aria-pressed',active===i);bar.append(b)
    });
    body.append(bar)
  }
  function line(a,b,meta,detail,click,img=''){
    return btn(img+'<span>'+a+'<small>'+meta+'</small></span><span>'+b+'<small>'+detail+'</small></span>',click,'smithRow')
  }
  function backBtn(fn,label='返回名录'){
    const b=btn('‹ '+label,fn,'smithBack');b.id='forgeBack';return b
  }
  function confirm(title,details,execute,again,label,done){
    show('forgeConfirm',title);
    info('<div class="smithHero">'+details+'</div>');
    btn(label,()=>{
      if(execute()){tone(612);done()}
      else{again();note('情况已变化，本次未生效')}
    },'primary').id='forgeAccept';
    btn('取消',again).id='forgeDecline';
    $('#forgeDecline').focus({preventScroll:true})
  }
  function simpleRoot(p){
    return elementOrder.map((k,i)=>({k,n:w.rootParts(p)[i]})).filter(x=>x.n>=20)
      .sort((a,b)=>Number(b.k===p.root)-Number(a.k===p.root)||b.n-a.n).map(x=>x.k+x.n).join(' · ')
  }
  function entry(p){
    const txt=p.job?.smithUid?'炉火 · '+artLabel({kind:p.job.rune}):p.rootAim?'参悟 '+spells[p.rootAim].name:
      p.item?title(p.item)+'　'+sigilText(p.item):simpleRoot(p);
    const b=btn((p.item?icon(p.item):rune(p.root))+'<span>灵根 · 炼器 · 授宝<small>'+txt+'</small></span><em>›</em>',
      ()=>{const at=body.scrollTop;actor(p,Number(!!p.job?.smithUid),()=>{biography(p);body.scrollTop=at},'返回人物志')},'smithEntry');
    b.id='forgePerson'
  }
  // A short first page also keeps long-lived worlds usable on small phones.
  function listView(rows,placeholder,render,state={},empty='没有符合条件的记录'){
    info('<input id="smithQuery" type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'">');
    const field=$('#smithQuery'),area=document.createElement('div');
    area.id='smithList';field.value=state.query||'';body.append(area);
    function filter(limit=14){
      area.replaceChildren();
      const query=field.value.trim(),exact=/^#\d+$/.test(query);
      const matches=rows.filter(r=>!query||(exact?r.item?.id===Number(query.slice(1)):r.search.includes(query)));
      let offset=0;
      if(!matches.length){area.textContent=query?'没有匹配项，试试姓名或清除搜索。':empty;return}
      const remember=()=>({query:field.value,scroll:body.scrollTop,limit:offset});
      function more(n){
        const end=Math.min(matches.length,offset+n);
        for(;offset<end;offset++)area.append(render(matches[offset],remember));
        if(offset<matches.length){
          const next=btn('继续查看 · 还有 '+(matches.length-offset)+' 条',()=>{next.remove();more(14)});
          area.append(next)
        }
      }
      more(limit)
    }
    field.oninput=()=>filter();filter(state.limit);body.scrollTop=state.scroll||0
  }
  function browse(tab=0,state={}){
    show('smithList','五行与灵宝');
    tabsFor('smithTabs',['灵根','器炉','持宝','宗库'],tab,i=>browse(i,{query:$('#smithQuery').value}));
    const rows=[];
    for(const p of w.people){
      if(p.beast||w.person(p.uid)!==p)continue;
      const s=w.sect(p.team),item=p.item;
      if(tab===0){
        const open=w.rootChoices(p).filter(k=>!w.practiceChoice(p,k));
        const label=p.rootAim?'参悟 '+artLabel({kind:p.rootAim}):open.length?'可择 '+open.join('、'):p.birthRoot||p.root+'灵根';
        const score=p.rootAim?100:open.length?40+open.length*3:p.birthRoot==='合生'?20:0;
        rows.push({p,s,score,label,meta:simpleRoot(p),info:rank(p)})
      }else if(tab===1){
        const j=p.job;
        if(j?.smithUid&&j.bearer===p.uid){
          const h=w.person(j.smithUid);
          rows.push({p,s,item,h,score:200+j.wait,label:j.wait?'守炉 '+j.wait+'/'+kilnTicks:'正在赴炉',meta:s?.name,info:spells[j.rune].name})
        }else if(item&&!item.sigil&&!j?.smithUid){
          const plans=w.kilnPlans(p);
          if(plans.length){
            const kinds=[...new Set(plans.map(o=>o.kind))];
            rows.push({p,s,item,plans,score:kinds.length*5+item.level,label:'可开炉 · '+kinds.join(''),meta:s.name,info:title(item)})
          }
        }
      }else if(tab===2&&item){
        rows.push({p,s,item,score:100*!!item.sigil+item.level*10+item.chain.length,
          label:title(item),meta:s?.name||'散修',info:sigilText(item)})
      }
    }
    if(tab===3){
      for(const s of w.sects)for(const item of s.relics||[]){
        rows.push({s,item,score:-item.stored,label:title(item),meta:item.stored+' 年归宗',info:sigilText(item)})
      }
      for(const site of w.sites)if(site.relic)rows.push({
        site,item:site.relic,score:2,place:siteTitle(site),meta:siteStatus(site),label:title(site.relic),info:sigilText(site.relic)
      });
      function cargo(a,carrier){
        for(const item of a?.relics||[])rows.push({chest:a,carrier,item,score:1,place:carrier?.name||a.name,
          meta:carrier?'护送至'+w.sect(carrier.team)?.name:'遗箱待取',label:title(item),info:sigilText(item)})
      }
      for(const a of w.chests||[])cargo(a);
      for(const p of w.people)if(p.job?.haul)cargo(p.job.haul,p)
    }
    rows.sort((a,b)=>b.score-a.score);
    for(const row of rows){
      const {p,s,item,plans,h}=row;
      row.search=[p?.name,p?.parentName,p?.secondName,s?.name,h?.name,row.place,row.site?.relicSource,row.label,row.meta,row.info,item?.maker,item?.id,item?.sigil?.by,
        ...(item?.chain||[]),...(p?.arts||[]).map(artLabel),...(plans||[]).map(a=>a.smith.name+spells[a.kind].name)].join(' ')
    }
    const ready=rows.filter(a=>!!a.plans).length,outside=rows.filter(a=>a.place).length;
    const headers=[
      ['五行灵根 · '+rows.length+' 人','灵根占比达到两成就能择术。有空位的修士排在前面，点人名查看五行和修炼进度。'],
      ['可开炉 '+ready+' 人　炼制中 '+(rows.length-ready)+' 炉','同门两人到场，守炉 '+kilnTicks+' 刻。完工消耗持宝人 2 灵材或宗库 1 玄铁。'],
      ['持宝 '+rows.length+' 人　铭术 '+rows.filter(a=>a.item?.sigil).length+' 件','在灵脉旁积攒灵材，筑基后依次消耗 4、8、12 份炼制和升品。点选法宝可指定同门接手。'],
      ['待授 '+(rows.length-outside)+' 件　流落在外 '+outside+' 件','每宗可存 '+relicSlots+' 件。入库满三年后为旧藏择主。满库时，最早的旧藏若无人能接，便藏入附近秘境，无处可藏才会散失。']
    ];
    const [head,lead]=headers[tab];
    info('<div class="smithHero"><strong>'+head+'</strong><p>'+lead+'</p></div>');
    listView(rows,tab===0?'搜姓名、宗门或灵根':'搜人名、宗门、术法或 #器号',(a,remember)=>{
      const {p,s,item}=a;
      const b=line(p?.name||a.place||s.name,a.label,a.meta,a.info,()=>{
        const prev=remember(),back=()=>browse(tab,prev);
        if(p)actor(p,Number(tab!==0),back);
        else if(a.site)sitePage(a.site,back);
        else if(a.carrier){center(a.carrier);inspect(a.carrier);following=followAccess.enabled;details()}
        else if(a.chest)inspectChest(a.chest);
        else stored(s,item,back)
      },tab===0?rune(p.root):item?icon(item):flame);
      if(p)b.dataset.actor=p.uid;
      if(item)b.dataset.relic=item.id;
      if(a.plans)b.dataset.ready='true';
      if(p?.job?.smithUid)b.dataset.firing='true';
      return b
    },state,tab===1?'暂无可开炉者。持宝者须年满十二，与懂得新术的筑基同门一同得闲。可先在「灵根」中择术，待门人积攒灵材。':'暂无待授的铭术法宝。');
    backBtn(vault,'返回藏经阁')
  }
  function actor(p,tab=0,back,returnText,expanded=false){
    if(w.person(p.uid)!==p||p.beast){browse();return}
    const again=(i=tab,all=expanded)=>actor(p,i,back,returnText,all);
    show('smithActor',p.name+' · '+rank(p));
    tabsFor('smithActorTabs',['五行择术','炼器与授宝'],tab,again);
    if(tab===0)rootsPage(p,again);
    else relicPage(p,again,expanded);
    if(w.canExhibit(p)){
      btn('天骄会 · 带上现有术法试招',()=>{
        const at=body.scrollTop;duelView.pick(p,()=>{again();body.scrollTop=at})
      }).id='sparWith'
    }
    const foot=document.createElement('div');foot.className='actions smithFoot';
    foot.append(backBtn(back||(()=>biography(p)),returnText||(back?'返回名录':'返回人物志')));
    foot.append(btn('在地图追踪',()=>trackPerson(p),'assistTool'));
    body.append(foot)
  }
  function rootsPage(p,again){
    const v=w.rootParts(p),limit=w.capacity(p),count=p.arts?.length||0;
    const selected=p.rootAim||p.root,canTrain=!p.home&&limit>count;
    const source=!p.elements?'旧档单灵根':p.origin?'化形':p.birthRoot||'天生';
    const list=elementOrder.map((k,i)=>'<div class="rootPart"><span style="color:'+colors[k]+'">'+k+
      '</span><span><i style="width:'+v[i]+'%;background:'+colors[k]+'"></i></span><b>'+v[i]+'%</b></div>').join('');
    info('<div class="smithHero"><div class="rootDiagram">'+wheel(p)+'<div>'+list+'</div></div>'+
      '<strong>'+source+' · '+p.root+'行主根</strong><p>'+affinities[p.root]+'　已学 '+count+' / '+limit+' 术</p></div>');
    if(canTrain){
      const need=w.insightNeeded(p),now=Math.min(need,Math.floor(p.insight||0));
      info('<div class="rootStatus"><b>'+(p.rootAim?'参悟 '+artLabel({kind:p.rootAim}):'随缘参悟')+'</b><span>静修 '+now+' / '+need+'</span></div>'+
        '<progress aria-label="静修进度" value="'+now+'" max="'+need+'"></progress><small>'+
        '依'+selected+'行吐纳，悟术进度 +'+(w.resonance(p,selected)/4)+'%。灵脉旁或灵气充盈处打坐更快。</small>')
    }
    info('<h3>下一门术法</h3>');
    const choices=w.rootChoices(p);
    if(p.job?.captive)info('<p>脱困后才能继续修行。</p>');
    else if(p.home||!limit||p.age<5)info('<p>入道炼气后即可静修择术。</p>');
    else if(count===limit)info('<p>术位已满。可借法宝施展别的术，或用元神改习卷中术。</p>');
    else if(!choices.length)info('<p>这副灵根能自悟的术法已经学全。可向师长求学或研读注本。</p>');
    else{
      const set=k=>{
        const at=body.scrollTop;
        if(w.choosePractice(p,k)){
          again();body.scrollTop=at;
          const target=body.querySelector('[data-practice="'+(k||'auto')+'"]');
          target?.focus({preventScroll:true});tone(536);
          note(k?'下次静修将参悟'+spells[k].name:'已恢复随缘参悟')
        }else note(w.practiceChoice(p,k))
      };
      for(const k of choices){
        const active=p.rootAim===k;
        const b=line(named(k),active?'已选定':'选择 '+k+'行',spells[k].text,'相合 '+w.resonance(p,k),()=>set(k));
        b.dataset.practice=k;b.setAttribute('aria-pressed',active);b.disabled=active;
        if(active)b.classList.add('selected')
      }
      const reset=btn('取消择术 · 随缘参悟',()=>set(null));reset.dataset.practice='auto';reset.disabled=!p.rootAim;
      info('<p>占两成以上即可选择。办完手头差事就地静修，遇敌仍会应战。择术保留进度并预留最后一个术位，也可由师长或注本提前教会。</p>')
    }
    if(p.arts?.length){
      info('<h3>本人所学</h3>');
      for(const a of p.arts)info('<div class="row"><span>'+named(a.kind)+'</span><small>'+artStages[a.stage]+' · '+a.casts+' 次</small></div>')
    }
    if(p.parentName){
      info('<h3>亲缘</h3>');
      for(const [uid,name] of [[p.parent,p.parentName],[p.second,p.secondName]]){
        if(!name)continue;
        const q=w.person(uid);
        if(q)line(name,q.root+'行主根',rank(q),simpleRoot(q),()=>{
          const at=body.scrollTop;actor(q,0,()=>{again();body.scrollTop=at},'返回子女')
        });
        else info('<p>'+name+' · 已离世</p>')
      }
    }
    info('<p>双亲合生时，五行各取双方一半，也有三成机会另生灵根。相合值取本行占比，加相生一行的一半，减相克一行的一半。相合越高，静修越快。</p>')
  }
  function preview(p,item){
    const k=item.sigil.kind,own=p.arts?.find(a=>a.kind===k);
    if(own)return p.name+'已会'+spells[k].name+'，仍用本人所学的'+artStages[own.stage]+'招式。';
    const stage=w.relicStage(p,item),score=w.resonance(p,k);
    return p.name+'可借'+spells[k].name+' · '+artStages[stage]+'。相合 '+score+
      (stage===item.level-1?'，已达本品上限。':score>=40?'，提升一阶。':'。')
  }
  function itemCard(a,p,s,site){
    const t=treasures[a.type],r=a.sigil,k=r?.kind;
    const extra=p?w.borrowedArt(p):null;
    const tag=r?named(k)+'　'+(extra?'可借 · '+artStages[extra.stage]:site?'争缘中':!p?'待授':!p.rank||p.home?'入道后可借':'本人已会'):'空器纹';
    info('<div class="smithHero"><div class="smithTitle">'+icon(a)+'<div><strong>'+title(a)+'</strong>'+
      '<small>器号 '+a.id+'　'+(site?site.relicSource+'所留':p?'持有人 '+p.name:s.name+'宗库')+'</small></div></div>'+
      '<p>'+t.text+' +'+t.power*a.level+'%'+(a.iron?'　玄铁增伤 10%':'')+'</p><div class="smithInset">'+tag+'</div></div>');
    if(r){
      const training=w.relicTraining(r),next=w.nextMastery(training);
      info('<p>'+r.year+' 年 · '+r.by+(r.mirror?'临终留术':'掌炉铭术')+'，原术'+artStages[r.stage]+'。此宝历代借术 '+r.casts+' 次。</p>'+
        '<div class="rootStatus"><b>器纹 · '+artStages[training]+'</b><span>'+(next?'再借 '+(next-r.casts)+' 次至'+artStages[training+1]:'器纹已圆满')+'</span></div>'+
        (next?'<progress aria-label="器纹修习" max="'+next+'" value="'+r.casts+'"></progress>':'')+
        '<small>'+spells[k].text+'，克'+spells[k].beat+'。'+(p?'持有人相合 '+w.resonance(p,k)+'。':'')+
        '相合满 40 提升一阶，上限随品级升至初悟、小成、大成。借术消耗灵息，离手即失。同术优先用本人所学。</small>')
    }else if(a.type===3)info('<p>空镜会留住主人身陨前出手最多的一门自修术法。若现在铭术，镜中不再留位。</p>')
  }
  function provenance(a){
    info('<h3>器物来历</h3><p>'+(a.born?a.born+' 年 · ':'')+'出自'+a.maker+'</p>');
    for(const step of a.refined||[])info('<p>'+step.year+' 年 · '+step.name+(step.rare?'借遗迹':'')+'淬至'+step.level+'品</p>');
    const f=a.found;
    if(f)info('<p>'+f.year+' 年 · '+f.by+'在'+f.site+'寻回'+f.from+'留下的旧藏</p>');
    info('<p>近六任持有人　'+a.chain.slice().reverse().join(' → ')+'</p>')
  }
  function kilnPanel(p,again){
    const j=p.job,smith=w.person(j.smithUid),holder=w.person(j.bearer);
    if(!smith||!holder){info('<p>有一人未能赴约，即将撤炉。</p>');return}
    const cost=j.fuel==='iron'?'宗库玄铁 1':'持宝人灵材 2';
    info('<div class="smithHero"><div class="smithTitle">'+flame+'<div><strong>'+j.name+' · '+spells[j.rune].name+'</strong>'+
      '<small>掌炉 '+smith.name+'　持宝 '+holder.name+'</small></div></div>'+
      '<p>'+(j.wait?'共同守炉 '+j.wait+' / '+kilnTicks+' 刻':'掌炉人距炉 '+Math.round(dist(smith,j))+' 格，持宝人距炉 '+Math.round(dist(holder,j))+' 格')+'</p>'+
      '<progress value="'+j.wait+'" max="'+kilnTicks+'" aria-label="铭术进度"></progress><small>成器时扣除'+cost+'。'+(paused?'世界已暂停，观炉时点播放继续。':'离开面板后继续推演。')+'</small></div>');
    btn('在地图观炉',()=>{$('#tip').hidden=true;window.sceneWatch.start(smith)},'primary').id='watchKiln';
    btn('撤炉',()=>confirm('撤炉','<strong>'+smith.name+' · '+artLabel({kind:j.rune})+'</strong><p>两人停止炼器，放弃本次进度，不扣材料。</p>',
      ()=>w.cancelKiln(p,j),()=>again(),'确认撤炉',()=>{again();note('已撤炉，材料仍在')})).id='cancelKiln'
  }
  function commission(option,again,expanded){
    const {p,smith,item,kind,stage,fuels}=option,s=w.sect(p.team),at=body.scrollTop;
    const goBack=()=>{again(1,expanded);body.scrollTop=at};
    const projection={level:item.level,sigil:{kind,stage,casts:0}};
    show('forgeConfirm','开炉铭术');
    info('<div class="smithHero"><div class="smithTitle">'+icon(item)+'<div><strong>'+p.name+' · '+w.relicName(item)+'</strong>'+
      '<small>掌炉 '+smith.name+' · 原术'+artStages[stage]+'</small></div></div><p>'+named(kind)+'　'+spells[kind].text+'</p>'+
      '<div class="smithInset" id="forgePreview">'+preview(p,projection)+'</div>'+
      '<small>两人赶往山门，合守 '+kilnTicks+' 刻后成器。每器仅能刻一术，不能改写。'+
      (item.type===3?'此镜刻术后将不再临终留术。':'')+'</small></div>'+
      '<h3>选择炼材</h3><p>'+p.name+'有 '+p.material+' 灵材，'+s.name+'有 '+(s.iron||0)+' 玄铁。完工时只扣所选的一项。</p>');
    for(const f of fuels){
      const b=btn(f==='iron'?'以 1 玄铁开炉 · 兼得增伤 10%':'以 2 灵材开炉',()=>{
        const started=w.startKiln(p,smith,item,kind,f);
        again();
        if(started){tone(575);note('两人已动身，点「在地图观炉」追看')}
        else note('人选或材料已变化，未能开炉')
      },'primary');b.dataset.fuel=f
    }
    btn('取消',goBack).id='forgeDecline';$('#forgeDecline').focus({preventScroll:true})
  }
  function plansFor(p,s,again,expanded){
    const options=w.kilnPlans(p);
    info('<h3>选人掌炉</h3>');
    if(!options.length){
      const why=!s||s.ruin?'须先加入宗门。':p.rank<1||p.home||p.age<12?'持宝者需年满十二并已炼气。':p.job?'持宝人正忙于'+p.action+'。':
        p.hp<50?'持宝人需恢复至五成气血。':w.kilnOrder(s)?'本宗已有一炉在炼。':p.material<2&&(!s.iron||p.item.iron)?
        '还需 '+(2-p.material)+' 份随身灵材。可在灵脉附近采集。':'暂无得闲的筑基同门能刻新术，掌炉人须年满十六、气血过半并亲自习得此术。';
      info('<p>'+why+'</p>');
      btn('查看各宗器炉',()=>browse(1));return
    }
    info('<small>相合值满 40，借术时提升一阶。每件法宝只能刻一次。</small>');
    const people=document.createElement('div');body.append(people);
    let cursor=0;
    function more(n){
      const stop=Math.min(options.length,cursor+n);
      for(;cursor<stop;cursor++){
        const o=options[cursor],k=o.kind;
        const b=line(named(k),o.smith.name+' ›',artStages[o.stage]+' · 克'+spells[k].beat,'相合 '+w.resonance(p,k),()=>commission(o,again,cursor>5));
        b.dataset.smith=o.smith.uid;b.dataset.rune=k;people.append(b)
      }
      if(cursor<options.length){
        const next=btn('查看其余 '+(options.length-cursor)+' 种人选',()=>{next.remove();more(options.length)});
        next.id='moreSmiths';people.append(next)
      }
    }
    more(expanded?options.length:5)
  }
  function relicPage(p,again,expanded){
    const a=p.item,s=w.sect(p.team);
    if(p.job?.smithUid)kilnPanel(p,again);
    if(!a){
      info('<p>'+p.name+'尚无法宝。筑基后在灵脉附近累积 4 份灵材即可炼制。</p><small>随身灵材 '+p.material+' 份</small>');
      if(s?.relics?.length)btn(s.name+'宗库 · '+s.relics.length+' 件待授',()=>browse(3,{query:s.name}));
      return
    }
    itemCard(a,p,s);
    info('<p>随身灵材 '+p.material+(s?'　宗库玄铁 '+(s.iron||0):'')+(a.level===3?'　已满品':'　升品需 '+(4+4*a.level)+' 灵材')+'</p>');
    if(!p.job?.smithUid){
      if(!a.sigil)plansFor(p,s,again,expanded);
      if(s&&!s.ruin)offer(s,a,p,again)
    }
    provenance(a)
  }
  function stored(s,item,back,returnText='返回宗库'){
    if(!s.relics?.includes(item)){back();return}
    show('smithStored',s.name+' · 宗库');
    const again=()=>stored(s,item,back,returnText);
    itemCard(item,null,s);offer(s,item,null,again);
    const rifts=w.openRifts(s);
    if(item.given!==w.year&&rifts.length){
      btn('藏入秘境 · '+rifts.length+' 处可选',()=>{
        show('smithRift','为'+w.relicName(item)+'选秘境');
        info('<p>只有同陆地、距宗门不超过 74 格、还剩一年以上且无人开始参悟的空境可选。各宗与散修都能争夺。</p>');
        for(const a of rifts){
          const n=w.people.filter(p=>p.job?.site===a.id).length;
          line(siteTitle(a),siteStatus(a),Math.round(dist(s,a))+' 格',n+' 人赴约',()=>{
            confirm('藏入秘境','<strong>'+title(item)+' → '+siteTitle(a)+'</strong><p>法宝将从'+s.name+
              '宗库取出，替代本次随机奇遇。藏入后无法撤回，别宗也能夺走。若无人得宝，秘境关闭时法宝会散失。</p>',
              ()=>w.dedicateRelic(s,item,a),again,'确认藏宝',()=>sitePage(a,()=>browse(3,{query:'#'+item.id})))
          }).dataset.rift=a.id
        }
        backBtn(again,'返回法宝')
      }).id='storeInRift'
    }else if(item.given!==w.year){
      const pos=w.newRiftPlace(s);
      if(pos)btn('开境藏宝 · 距山门 '+Math.round(dist(pos,s))+' 格',()=>{
        let site;
        confirm('开境藏宝','<strong>'+title(item)+' → 新秘境</strong><p>在'+s.name+'附近开一处十年秘境，占用一处天道秘境名额。各宗与散修均能争宝，得主可佩戴或上交宗库。</p>'+
          '<small>此宝会立即离开宗库，不能撤回。无人得宝时会随秘境关闭而散失。</small>',
          ()=>(site=w.openTreasureRift(s,item,pos)),again,'确认开境藏宝',()=>sitePage(site,()=>browse(3,{query:'#'+item.id})))
      }).id='openTreasureRift';
      else info('<small>附近暂无空境。可在同陆地距山门 74 格内另开秘境，天道同时最多开启三处。</small>')
    }
    provenance(item);backBtn(back,returnText)
  }
  function offer(s,item,holder,again){
    const given=item.given===w.year;
    const b=btn(given?'本年已授出，明年可再传':'选择同门授宝',()=>{
      const top=body.scrollTop;
      recipients(s,item,holder,()=>{again();body.scrollTop=top})
    },item.sigil?'primary':'');
    b.id='awardRelic';b.disabled=given
  }
  function recipients(s,item,holder,back,state={}){
    show('smithAward','选择受赠者');
    info('<div class="smithHero"><strong>'+title(item)+' · '+(holder?.name||s.name+'宗库')+'</strong>'+
      '<p>'+(holder?'授给一位尚无法宝的同门修士。':'优先授给尚无法宝的同门。宗藏也可替换低品普通法宝，旧器会回炼成灵材。')+
      '一件法宝每年只能主动授出一次。</p></div>');
    const k=item.sigil?.kind;
    const rows=w.people.filter(p=>!w.awardReason(s,item,p,holder)).map(p=>{
      const known=p.arts?.some(a=>a.kind===k),score=k?w.resonance(p,k):0;
      const label=!k?simpleRoot(p):known?'本人已会':'相合 '+score+' · '+artStages[w.relicStage(p,item)];
      return {p,label,score:(known?-1:score)-(p.item?200:0),search:[p.name,rank(p),simpleRoot(p),...(p.arts||[]).map(artLabel)].join(' ')}
    }).sort((a,b)=>b.score-a.score||b.p.rank-a.p.rank||a.p.uid-b.p.uid);
    listView(rows,'搜姓名、灵根或术法',({p,label},remember)=>{
      const b=line(p.name,rank(p),p.item?'将回炼 '+w.relicName(p.item):p.age+' 岁',label,()=>{
        const prev=remember(),again=()=>recipients(s,item,holder,back,prev);
        const old=holder&&w.borrowedArt(holder);
        const summary='<strong>'+title(item)+'</strong><p>'+(holder?.name||s.name+'宗库')+' → '+p.name+'</p>'+
          (k?'<div id="awardPreview" class="smithInset">'+preview(p,item)+'</div>':'')+'<small>'+
          (holder?'原主失去这件法宝及其加成。':'此宝将从宗库中取出。')+
          (old?holder.name+'将无法再借'+artStages[old.stage]+'的'+artLabel(old)+'。':'')+'</small>'+
          (p.item?'<p id="reforgeWarning">原有的'+title(p.item)+'（器号 '+p.item.id+'）将回炼为 '+p.item.level+' 份灵材，无法取回。</p>':'');
        confirm('授予法宝',summary,()=>w.awardRelic(s,item,p,holder),again,p.item?'确认回炼旧器并授宝':'确认授宝',()=>{
          actor(p,1,()=>browse(2,{query:p.name}));note(p.name+'接过了'+w.relicName(item))
        })
      },rune(p.root));b.dataset.recipient=p.uid;return b
    },state,'本宗暂无可以接宝的同门。');
    backBtn(back,'返回法宝')
  }
  function siteRelic(a){
    itemCard(a.relic,null,null,a);provenance(a.relic)
  }
  function trace(id){
    const p=w.people.find(q=>q.item?.id===id),site=w.sites.find(a=>a.relic?.id===id);
    const has=a=>a.relics?.some(t=>t.id===id),s=w.sects.find(has);
    if(p)actor(p,1,opportunities,'返回天下机缘');
    else if(site)sitePage(site);
    else if(s)stored(s,s.relics.find(t=>t.id===id),opportunities,'返回天下机缘');
    else if((w.chests||[]).some(has)||w.people.some(q=>q.job?.haul&&has(q.job.haul)))browse(3,{query:'#'+id});
    else return false;
    return true
  }
  return {browse,actor,entry,stored,flame,listView,siteRelic,trace}
})();

;
'use strict';
// A replay consumes snapshots from the exhibition. It never advances the map.
const duelView=(()=>{
  const palette={金:'#ffe798',水:'#9bcfff',木:'#8ced9e',火:'#ff9868',土:'#dfb5ff'};
  const who=p=>p.name+' · '+ranks[p.rank];
  const spellsOf=p=>w.castableArts(p).map(a=>(a.relic?'借·':'')+w.artName(a.kind)).join('、')||'尚无术法';
  function pick(a,back,state){
    show('sparChoose',a?'为'+a.name+'选对手':'选择出场修士');
    if(a)info('<p>'+who(a)+'　'+spellsOf(a)+'</p>');
    const rows=w.people.filter(p=>p!==a&&w.canExhibit(p)).map(p=>({
      p,search:[p.name,ranks[p.rank],p.root,w.sect(p.team)?.name,spellsOf(p),p.item?w.relicName(p.item):''].join(' ')
    })).sort((x,y)=>Number(!!w.borrowedArt(y.p))-Number(!!w.borrowedArt(x.p))||y.p.rank-x.p.rank||x.p.uid-y.p.uid);
    btn('‹ '+(a?'返回':'返回天骄会'),back).id='sparBack';
    forgeView.listView(rows,'搜姓名、境界、宗门或术法',({p},remember)=>{
      const b=btn('<span>'+who(p)+'<small>'+spellsOf(p)+'</small></span><span>'+p.root+'灵根<small>'+
        (w.sect(p.team)?.name||'散修')+'</small></span>',()=>{
          const prev=remember(),again=()=>pick(a,back,prev);
          if(!a)pick(p,again);
          else open(w.duel(a,p),again,'返回选人')
        },'smithRow');
      b.dataset.fighter=p.uid;return b
    },state,'暂无可以切磋的修士。')
  }
  function scenery(){
    const terrace=document.getElementById('terrace');
    if(terrace.complete&&terrace.naturalWidth){
      const layer=tileCanvas(528,186);
      layer.getContext('2d').drawImage(terrace,0,0,528,186);
      return layer
    }
    // Draw the terrace once at the same pixel density as on-map actors.
    const base=tileCanvas(176,62),ctx=base.getContext('2d'),b=pen(ctx);
    const sky=ctx.createLinearGradient(0,0,0,42);
    sky.addColorStop(0,'#284468');sky.addColorStop(.47,'#b77375');sky.addColorStop(1,'#f6b876');
    b(0,0,176,62,sky);oval(ctx,87,20,12,12,'#ffcca0');oval(ctx,87,20,10,10,'#ffebae');
    for(const [x,y,n] of [[12,14,22],[96,19,26],[59,24,28],[118,6,11],[24,7,9]]){
      b(x,y,n,1,'#ffd5959e');b(x+6,y-2,n*.6,2,'#f7c1a660')
    }
    for(let n=0;n<3;n++)for(let x=0;x<176;x++){
      const y=25+7*n+5*Math.sin(.069*x+n*3)-4*Math.sin(.23*x+n*4)-Math.abs(x-88)*.11;
      b(x,y,1,51-y,['#88627b','#4e5369','#244357'][n])
    }
    for(const x of [22,148]){
      b(x,8,1,29,'#253045');
      for(let n=0;n<3;n++){
        const y=12+n*6,r=4+n*2;
        b(x-r+1,y,2*r-1,8,'#263246');
        for(let i=-r-3;i<=r+3;i++)b(x+i,y+Math.min(2,Math.abs(i)*.67)-(Math.abs(i)===r+3?1:0),1,2,'#152839');
        for(let i=-r+2;i<=r-2;i+=3)b(x+i,y+4,1,2,'#ffd97b')
      }
    }
    b(0,37,176,7,'#31555b');b(0,38,176,1,'#b08970');b(0,41,176,1,'#d2a370');
    for(let i=0;i<176;i+=16){b(i+7,35,3,9,'#253347');b(i+6,34,5,2,'#4d5362');b(i+6,33,5,1,'#bb956e')}
    for(const x of [9,166]){
      b(x-1,19,3,32,'#432d33');b(x,19,1,32,'#bf7353');b(x-4,18,9,2,'#393046');
      b(x-3,21,7,10,'#ad3b33');b(x-2,22,5,7,'#ff8241');b(x-1,22,3,7,'#ffe38f');
      b(x-3,20,7,2,'#49283b');b(x-3,30,7,1,'#48243c')
    }
    b(0,44,176,18,'#263b4d');b(0,45,176,10,'#7c7976');
    for(let n=0;n<2;n++)for(let i=-12+n*10;i<176;i+=21){
      b(i,45+n*5,20,4,'#a59a86');b(i+2,45+n*5,17,1,'#dfbb8d')
    }
    b(0,55,176,1,'#eab677');b(0,57,176,2,'#435264');
    for(let i=0;i<176;i+=9)b(i,60,6,1,'#637080');
    return base
  }
  function paint(ctx,base,actors,event,prev,progress,held){
    const b=pen(ctx),strength=event.side==null?0:Math.sin(progress*Math.PI);
    const loc=event.actors.map((a,i)=>{
      const start=prev.actors[i].x,move=start+(a.x-start)*Math.min(1,progress*2);
      return 88+Math.sign(move-4.5)*(19+Math.abs(move-4.5)*9)
    });
    ctx.drawImage(base,0,0,176,62);
    const source=event.side,target=event.heal?source:1-source;
    const color=palette[event.spell]||'#ffdf83';
    for(let i=0;i<2;i++){
      const a=event.actors[i],sign=i?-1:1;
      const x=Math.round(loc[i]+(i===source&&event.kind==='strike'?sign*strength*15:0));
      const y=50+(a.hp<=0?4:0);
      if(a.hp<=0)ctx.globalAlpha=.5;
      const moving=progress<.5&&a.x!==prev.actors[i].x;
      const stroke=i===source?strength:i===target&&!event.heal?-strength*.65:0;
      ctx.save();
      if(actors[i].rank>=18){ctx.translate(x,y);ctx.scale(1.34,1.34);ctx.translate(-x,-y)}
      figure(ctx,{uid:actors[i].uid,team:actors[i].team,origin:actors[i].origin,school:actors[i].school,rank:actors[i].rank,left:!!i,blessed:actors[i].blessed,hp:100},
        x,y,i?'#ec7048':'#49d8c5',progress*.32+event.at,moving,stroke);
      ctx.restore();ctx.globalAlpha=1;
      if(a.ward){
        ctx.strokeStyle='#7ffffd';ctx.lineWidth=.85;ctx.beginPath();
        ctx.ellipse(x,y,12,3,0,0,Math.PI*2);ctx.stroke()
      }
      if(a.exposed)for(const d of [-1,1])for(let k=0;k<5;k++)b(x+d*(8+k),y-15+k,1,2,'#ff9075');
      if(a.mark)immortalFX.seal(ctx,x,y-31,.58);
      if(a.shield){
        for(let j=0;j<10;j++)b(x+sign*(9+3*Math.sin(j*.35)),y-21+j*2,2,2,j%2?'#ffc25f':'#fffba2')
      }
      if(a.bound)for(let j=-6;j<=6;j++)b(x+j,y-3+Math.cos(j),1,3,j%2?'#7cd458':'#318455');
      if(a.ice)for(const d of [-6,0,6])b(x+d,y-4,2,6,'#76e4ff');
      if(a.fire)for(let f=0;f<7;f++)b(x+6*Math.sin(f),y-2-(f*4+progress*13)%17,2,3,f%2?'#ff652e':'#ffe277')
    }
    // Keep a readable impact pose on seek, pause and reduced-motion playback.
    const t=held?.53:progress;
    if(event.reaction){
      const realm=actors[1-source].rank,at=loc[1-source];
      if(realm>=18)immortalFX.paint(ctx,b,{realm,power:event.reaction,heal:true,broken:event.broken},at,40,at,40,t,spellView.power);
      else if(strength&&progress<1)spellView.power(ctx,b,event.reaction,at,40,progress)
    }
    if((event.power||event.kind==='echo')&&actors[source].rank>=18){
      immortalFX.paint(ctx,b,{...event,realm:actors[source].rank,echo:event.kind==='echo'},loc[source],40,loc[target],40,t,spellView.power);return
    }
    if(!strength||progress>=1||event.kind==='burn')return;
    if(event.power){spellView.power(ctx,b,event.power,loc[target],40,progress);return}
    const from=loc[source],to=loc[target],drift=Math.min(1,progress*1.5);
    if(event.heal||drift>=1){
      for(let i=0;i<12;i++){
        const r=3+strength*11;
        b(to+r*Math.sin(i*.524),38+r*Math.cos(i*.524),2,2,color)
      }
    }else for(let i=0;i<10;i++){
      const t=drift-i/40;
      if(t<0)break;
      const y=38-(event.kind==='strike'?3:12)*4*t*(1-t);
      b(from+(to-from)*t-2,y-1,4,3,i<3?'#fff9d3':color)
    }
  }
  function describe(e,players){
    if(!e.at)return '双方满血入场，按灵根、术法和法宝自动应对。';
    const a=players[e.side],other=e.actors[1-e.side];
    const action=e.kind==='echo'?'帝印追击':e.power?w.powerRule(e.power).name:e.kind==='burn'?'余焰':e.kind==='strike'?'近击':w.artName(e.spell)+(e.branch?'·'+e.branch:'');
    const facts=[(e.heal?'恢复 ':'扣血 ')+Math.abs(e.change).toFixed(1)];
    if(e.force&&e.force!==1)facts.push('境界 ×'+e.force.toFixed(2));
    if(e.detail)facts.push(e.detail);
    if(e.reaction)facts.push('对方触发'+w.powerRule(e.reaction).name);
    if(e.counter)facts.push('克'+players[1-e.side].root+'行');
    if(e.absorbed)facts.push('挡下 '+e.absorbed.toFixed(1));
    if(e.aid)facts.push(e.aid);
    if(!e.power&&e.spell==='水')facts.push('减速');
    if(!e.power&&e.spell==='木'&&!e.heal&&other.bound)facts.push('缚足');
    if(!e.power&&e.spell==='土')facts.push('岩盾 '+Math.ceil(e.actors[e.side].shield));
    if(e.spell==='火'&&other.fire)facts.push('余焰 '+other.fire+' 次');
    return '<b>'+a.name+' · '+(e.relic?'借宝 ':'')+action+'</b><small>'+facts.join('　')+'</small>'
  }
  function summary(bout){
    const end=bout.frames[bout.frames.length-1].actors;
    return bout.winner.name+'胜 · '+bout.turn+'合 · 余血 '+Math.ceil(end[bout.side].hp)
  }
  function open(original,back,label='返回战报',opening=''){
    if(!original){back();return}
    const actors=[original.a,original.b],base=scenery();
    const portraits=original.study?actors.map((p,i)=>({...p,team:i?2:1})):actors;
    show('duelWatch',original.study?'三境试招':original.a.name+' 对 '+original.b.name);
    if(original.study){
      info('<div id="realmPairs" aria-label="选择交手境界"></div>');
      for(const [hi,lo] of [[19,18],[20,19],[20,18]]){
        const el=btn(ranks[hi]+'对'+ranks[lo],()=>study(back,hi,lo));
        el.setAttribute('aria-pressed',String(hi===original.a.rank&&lo===original.b.rank));
        el.dataset.pair=hi+'-'+lo;$('#realmPairs').append(el)
      }
    }
    info('<div class="sparStage"><div class="sparNames">'+actors.map((p,i)=>
      '<div><b'+(p.rank>=18?' style="color:'+immortalFX.color(p.rank)+'"':'')+'>'+p.name+(original.study?'':p.rank>=18?' · '+ranks[p.rank]:' · '+p.root)+'</b><progress aria-label="'+p.name+'气血" max="100" value="100"></progress>'+
      '<small id="sparStatus'+i+'"></small></div>').join('')+'</div>'+
      '<canvas width="528" height="186" id="sparBoard" aria-label="切磋回放"></canvas>'+
      '<div class="sparEvent"><span id="sparTick"></span><div id="sparMove"></div></div></div>'+
      '<input id="sparSeek" type="range" value="0" aria-label="切换出招">'+
      '<div class="actions sparControls"><button id="sparPrev">上一步</button><button id="sparPlay" class="primary">回放</button><button id="sparNext">下一步</button></div>'+
      '<div id="sparResult"></div>');
    const board=$('#sparBoard'),ctx=board.getContext('2d'),seek=$('#sparSeek'),play=$('#sparPlay'),
      prev=$('#sparPrev'),next=$('#sparNext'),caption=$('#sparMove'),tick=$('#sparTick'),result=$('#sparResult');
    ctx.scale(3,3);ctx.imageSmoothingEnabled=false;
    const panels=Array.from(document.querySelectorAll('.sparNames>div'));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame=0,bout=original,animation=0,playing=false,start=0;
    const last=()=>bout.frames.length-1;
    function showStep(i,phase=1){
      frame=i;const e=bout.frames[i];
      for(const [side,a] of e.actors.entries()){
        panels[side].querySelector('progress').value=a.hp;
        panels[side].querySelector('small').textContent='血 '+Math.ceil(a.hp)+'　息 '+a.spirit+(a.shield?'　盾 '+Math.ceil(a.shield):'')
      }
      tick.textContent=e.at+' 刻';caption.innerHTML=describe(e,actors);
      seek.value=i;prev.disabled=!i;next.disabled=i===last();
      play.textContent=playing?'暂停':i===last()?'重播':'回放';
      paint(ctx,base,portraits,e,bout.frames[Math.max(0,i-1)],phase,phase===1&&(!playing||reduced))
    }
    function stop(){
      if(animation)cancelAnimationFrame(animation);
      animation=0;playing=false;play.textContent=frame===last()?'重播':'回放'
    }
    function render(t){
      if(!board.isConnected||mode!=='duelWatch'||!playing){stop();return}
      if(t-start>=760){
        if(frame===last()){stop();return}
        start=t;showStep(frame+1,reduced?1:0)
      }else if(!reduced)paint(ctx,base,portraits,bout.frames[frame],bout.frames[Math.max(0,frame-1)],Math.min(1,(t-start)/590));
      animation=requestAnimationFrame(render)
    }
    function replay(){
      stop();playing=true;start=performance.now();
      showStep(frame===last()?0:frame);animation=requestAnimationFrame(render)
    }
    play.onclick=()=>playing?stop():replay();
    seek.oninput=()=>{stop();showStep(+seek.value)};
    prev.onclick=()=>{stop();showStep(Math.max(0,frame-1))};
    next.onclick=()=>{stop();showStep(Math.min(last(),frame+1))};
    if(original.archive){
      seek.max=last();result.textContent=original.year+' 年 · '+original.kind+' · '+summary(original);
      btn('‹ '+label,()=>{stop();back()}).id='sparReturn';
      showStep(0);if(!reduced)replay();return
    }
    const hasLoan=actors.some(p=>w.borrowedArt(p));
    info('<h3>换一招试试</h3><small>每场补满气血和灵息，五刻一合。'+(hasLoan?'选「全场不借术」可单独比较器术的作用，法宝加成保留。':'选定起手后，修士会自动应对。')+'</small><div class="sparChoices"></div>');
    const fields=actors.map((p,i)=>{
      const label=document.createElement('label'),field=document.createElement('select');
      label.textContent=p.name;
      field.id='opening'+i;field.setAttribute('aria-label',p.name+'起手');
      field.add(new Option('自动选招',''));
      for(const a of w.castableArts(p))field.add(new Option((a.relic?'借·':'')+w.artName(a.kind),a.kind));
      for(const a of w.powers(p))if(a.role==='攻')field.add(new Option('神通·'+a.name,'power'+a.rank));
      if(!i&&opening)field.value=opening;
      field.add(new Option('首合留力','wait'));
      if(w.borrowedArt(p))field.add(new Option('全场不借术','own'));
      label.append(field);$('.sparChoices').append(label);return field
    });
    function recalculate(){
      stop();
      const values=fields.map(f=>f.value),changed=values.some(Boolean);
      bout=changed?(original.study?w.compareRealms(actors[0].rank,actors[1].rank,...values):w.duel(...actors,...values)):original;
      seek.max=last();
      const baseLabel=original.study?'自动选招':'原局';
      result.innerHTML='<b>'+(changed?'试招':baseLabel)+'　'+summary(bout)+'</b>'+
        (changed&&summary(original)!==summary(bout)?'<small>'+baseLabel+'　'+summary(original)+'</small>':'');
      showStep(0);
      if(!reduced)replay()
    }
    fields.forEach(f=>{f.onchange=recalculate});
    btn('‹ '+label,()=>{stop();back()}).id='sparReturn';
    if(original.study){
      info('<p>双方灵根、术法与装备相同，左方先手。每差一境，神通首击威力相差两成。试招不改变世界。</p>'+
        '<small>仙王起，麒麟灵域减轻凝石和冥焰。仙尊起，白虎破军可击碎同境或低境对手的灵域。仙帝有余力时多耗一息，三刻后帝印追击。</small>');
      recalculate();return
    }
    info('<h3>两方招式</h3>');
    for(const p of actors)info('<p>'+who(p)+'</p><small>'+spellsOf(p)+(w.powers(p).length?'<br>神通 · '+(w.chosenPower(p)?.name||'临阵自选')+'　共 '+w.powers(p).length+' 式':'')+'</small>');
    info('<small>首合留力会延后五刻再施法。此处只演算化身，试招不改原赛果和世界进度。</small>');
    recalculate()
  }
  function study(back,hi=20,lo=18){
    open(w.compareRealms(hi,lo),back,'返回',hi===19?'power19':'power9')
  }
  function latest(back){
    const m=w.lastSpar;
    if(!m)return;
    btn('<span>最近切磋 · '+m.year+' 年<small>'+m.a.name+' 对 '+m.b.name+' · '+m.kind+'</small></span><span>回放 ›</span>',
      ()=>open({...m,archive:true,winner:m.side?m.b:m.a},back,'返回修真之路'),'smithRow').id='lastSpar'
  }
  return {open,pick,study,latest}
})();

;
﻿'use strict';
const lightMap=(()=>{
  const colors={金:'#ffdc75',木:'#90fa96',水:'#75e8ff',火:'#ff9d58',土:'#eab589'};
  const entries=()=>Object.values(w.lanterns);
  const site=p=>w.lanterns[p.job?.torch||p.duty?.torch];
  function nearby(a){
    let closest,r=30;
    for(const place of [...w.villages,...w.sects]){
      const d=dist(place,a);
      if(d<r){closest=place;r=d}
    }
    return closest?closest.name+(closest.ruin?'旧址':'附近'):a.region
  }
  function draw(b,t){
    for(const a of entries()){
      if(!w.dry(a.x,a.y)||Math.abs(a.x-cx)*scale>width/2+25||Math.abs(a.y-cy)*scale>height/2+50)continue;
      const x=Math.round(a.x*U),y=Math.round(a.y*U),col=colors[a.element];
      const p=w.carrier(a);
      if(scale<2.2&&!p){
        if(a.lit){b(x-3,y-6,7,8,'#673328');b(x-2,y-5,5,5,col);b(x,y-7,1,9,'#fff4bb')}
        continue
      }
      const now=p?.action==='点亮心灯';
      const warm=now||a.lit;
      if(p){
        g.save();g.lineWidth=1;g.strokeStyle=now?'#fff6ac':col;
        g.setLineDash([4,2]);g.lineDashOffset=-4*t;
        g.beginPath();g.ellipse(x,y,12,5,0,0,Math.PI*2);g.stroke();g.restore()
      }
      oval(g,x,y+1,9,3,'#1c313577');
      const lantern=mapArt.draw(g,warm?'燃灯':'心灯',x,y+2,26);
      if(!lantern){
        b(x-7,y-2,15,4,'#443336');b(x-6,y-2,13,2,'#a1805c');
        b(x-4,y-6,9,4,'#67554c');b(x-3,y-6,7,4,'#8e8472');
        b(x-6,y-7,13,2,'#552b25');b(x-5,y-8,11,1,'#edba5d');
        b(x-5,y-17,11,9,'#5e2728');b(x-4,y-16,9,8,warm?col:'#46505a');
      }
      if(warm){
        const h=5+Math.round(Math.sin(t*8+a.id)*1.4);
        if(lantern){
          g.save();g.globalAlpha=.25+h*.05;
          oval(g,x,y-11,2,2,col);g.restore()
        }else{
          b(x-2,y-14,5,5,'#fff7ca');b(x-1,y-9-h,3,h,'#fffceb')
        }
        for(let i=0;i<(now?11:4);i++){
          const k=(t*10+i*7+a.id)%18;
          b(x+Math.sin(i*17+t*2)*7,y-8-k,1,2,i%2?col:'#ffed99')
        }
      }else if(!lantern){
        b(x-2,y-11,5,1,'#99927c');b(x,y-13,1,2,'#f3c665')
      }
      if(lantern)continue;
      for(let i=-8;i<=8;i++){
        const dy=y-21+Math.min(3,Math.floor(Math.abs(i)/2))-(Math.abs(i)>6?2:0);
        b(x+i,dy,1,y-16-dy,'#29343e');b(x+i,dy+1,1,1,'#75999a')
      }
      b(x-1,y-23,3,4,'#d88a41');b(x,y-24,1,4,'#fff6b1');
      for(const side of [-1,1]){
        b(x+side*5,y-16,1,9,'#e1a744');
        b(x+side*7,y-16,1,5,'#9c3428');b(x+side*7-1,y-12+Math.sin(t*4),3,3,warm?col:'#d14d32')
      }
    }
  }
  function actor(p,b,x,y,t){
    const a=site(p);if(!a)return;
    const dir=p.action==='点亮心灯'?1:p.left?-1:1;
    const xx=x+dir*7,yy=y-(p.action==='点亮心灯'?13:8)+Math.sin(t*5);
    b(xx,y-14,1,14,'#593129');b(xx-4,yy-4,9,9,'#7d2920');
    b(xx-3,yy-3,7,7,colors[a.element]);b(xx-1,yy-3,3,7,'#fff6ab');
    b(xx-3,yy-5,7,2,'#f6c676');b(xx-3,yy+4,7,1,'#f69949');b(xx,yy+5,1,4,'#ee5834');
    if(p.action==='点亮心灯')for(let i=0;i<7;i++){
      const f=(i*.15+t*.7)%1;
      b(xx+(a.x*U-xx)*f,yy-8*Math.sin(f*Math.PI),2,2,'#ffef9e')
    }
  }
  function pick(x,y){
    if(scale<3.5)return;
    return entries().find(a=>w.dry(a.x,a.y)&&Math.abs(X(a.x)-x)<scale*2.7&&Math.abs(Y(a.y)-y-scale*3.8)<scale*4)
  }
  function view(id){
    const a=w.lanterns[id];
    if(!a)return book();
    const carrier=w.carrier(a),keeper=w.person(a.keeperId),first=w.person(a.witness);
    show('light',a.name+' · '+nearby(a));
    info('<div class="era"><small>'+a.year+' 年 · '+a.kind+'</small><h3>'+a.witnessName+'许下点灯心愿</h3>'+
      '<p>'+(a.lit?a.lit+' 年，'+a.keeper+'点亮了这盏灯。附近的灵气随之回升。':
        carrier?carrier.name+(carrier.uid===a.witness?'带着火种亲自赴约。':'接过了这份心愿。'):
        '乡亲、族人或同门也可以替许愿人点灯。')+'</p></div>');
    if(carrier)followCourt(carrier,'掌灯人',carrier.action+' · '+Math.ceil(dist(carrier,a))+' 格');
    if(w.dry(a.x,a.y))btn('在地图查看'+a.name,()=>{close();select(0);center(a);scale=9},'primary').id='findLamp';
    if(first&&first!==carrier)personRow(first,'许愿者');
    if(keeper&&keeper!==first)personRow(keeper,'掌灯人');
    btn('乡里灯火',book);btn('回到山海志',journal)
  }
  function book(){
    show('lights','乡里灯火');
    const lights=entries().sort((a,b)=>Number(!!a.lit)-Number(!!b.lit)||(b.lit||b.year)-(a.lit||a.year));
    if(!lights.length)info('<p>此地还没有灯火。行商归乡、乡人获救或战事平息时，有人会许愿点灯。</p>');
    else info('<p>小人会为亲历的事点灯，亲友也能接力。灯亮时附近灵气回升，掌灯人得到 6 点元神。</p>');
    const grid=document.createElement('div');grid.id='waylights';body.appendChild(grid);
    for(const a of lights){
      const keeper=w.carrier(a);
      const status=a.lit?a.keeper+' · '+a.lit+' 年点亮':keeper?keeper.name+' · '+keeper.action:a.witnessName+' · 等待接力';
      const el=btn('<span aria-hidden="true"></span><b>'+a.name+'</b><small>'+nearby(a)+' · '+a.kind+'</small><small>'+status+'</small>',()=>view(a.id));
      if(a.lit)el.className='lit';else if(keeper)el.className='onWay';
      el.dataset.lamp=a.id;el.style.setProperty('--fire',colors[a.element]);
      grid.appendChild(el)
    }
    btn('回到山海志',journal)
  }
  return {draw,actor,pick,book,view,site}
})();


;
﻿'use strict';
// Grain store, alarm and shelter share a village incident. All locations come from the simulation.
const hillMap=(()=>{
  const sheltering=p=>p.home&&['躲避山兽','赶往避险','暂避兽患'].includes(p.action);
  const active=p=>p.prowl||p.job?.rain||p.duty?.repel||p.duty?.grain||sheltering(p);
  function target(p){
    if(p.prowl)return p.prowl.back?p.prowl.den:p.prowl.store;
    if(sheltering(p))return w.alarmBeast(w.village(p.home))?.prowl.cover;
    if(p.duty?.repel||p.duty?.grain)return w.tripTarget(p);
    if(p.job?.rain)return p.job
  }
  function role(p){
    if(p.prowl)return p.prowl.grain?'cart':'paw';
    if(p.job?.rain)return 'rain';
    if(p.duty?.grain)return 'cart';
    if(p.duty?.repel)return 'flame';
    if(sheltering(p))return 'shield'
  }
  function verb(p){
    const a=p.prowl;
    if(a)return a.grain?'衔粮':a.back?'退山':a.wait?'偷粮':a.hidden?'潜行':'下山';
    if(p.job?.rain)return p.job.wait?'行雨':'还愿';
    if(p.duty?.repel)return w.person(p.duty.repel)?.prowl?.grain?'追粮':'护仓';
    if(p.duty?.grain)return '归仓';
    if(sheltering(p))return '避险'
  }
  function detail(p){
    if(p.prowl){
      const a=p.prowl,v=w.village(a.village);
      return v.name+' · '+(a.grain?'衔走 '+a.grain+' 粮':a.back?'正逃回山中':a.hidden?'潜近村仓':a.wait?'偷粮 '+a.wait+'/10':'村仓余粮 '+v.food)
    }
    if(p.job?.rain)return w.village(p.job.rain).name+' · 行雨 '+(p.job.wait||0)+'/24 · 可增收 '+p.riceDebt.grain+' 粮';
    const v=w.village(p.home);
    if(p.duty?.repel)return v.name+' · '+(w.person(p.duty.repel)?.name||'山兽已退')+' · '+(p.pet?p.pet.name+'助阵':'持火把护村');
    if(p.duty?.grain)return v.name+' · 正送回 '+p.duty.grain+' 粮';
    if(sheltering(p))return v.name+' · 躲避山兽，锣声停后再回去'
  }
  function bundle(b,x,y){
    if(mapArt.draw(g,'粮袋',x,y+1,11))return;
    b(x-3,y-9,7,2,'#845130');b(x-2,y-8,5,3,'#e79b4a');
    b(x-5,y-5,11,6,'#613823');b(x-4,y-6,9,6,'#ce883d');
    b(x-2,y-7,5,1,'#8d5030');b(x-4,y-4,9,2,'#f5cf6b');
    b(x-3,y-5,2,5,'#ffdf90');b(x+2,y-5,1,5,'#935333')
  }
  function draw(b,t){
    for(const v of w.villages){
      if(Math.abs(v.x-cx)*scale>width/2+19*scale||Math.abs(v.y-cy)*scale>height/2+24*scale)continue;
      if(v.rainCrop>0){
        for(let i=0;i<5;i++){
          const x=v.farm.x*U-7+i*3,y=v.farm.y*U;
          b(x,y-6,1,6,'#41703b');b(x-1,y-7+Math.sin(t+i),3,4,'#ffee67');
          b(x,y-11-(t*5+i*7)%9,1,2,'#86ffcf')
        }
      }
      const a=w.alarmBeast(v)?.prowl;
      if(!a)continue;
      const x=Math.round(a.store.x*U),y=Math.round(a.store.y*U),beat=Math.sin(t*11);
      g.save();g.lineWidth=1;g.strokeStyle='#ffdb7888';
      const wave=12+(t*23)%25;
      g.beginPath();g.ellipse(x,y,wave,wave*.55,0,0,Math.PI*2);g.stroke();g.restore();
      oval(g,x,y+1,12,4,'#44271d73');
      const gong=mapArt.draw(g,'警锣',x,y+2,26);
      const u=x+beat*1.8;
      if(!gong){
        for(const i of [-9,8]){
          b(x+i,y-24,3,26,'#4d3021');b(x+i,y-21,1,22,'#b5693d');
          b(x+i-1,y-20,5,3,'#d33a2a');b(x+i-1,y-19,5,1,'#ffe391')
        }
        b(x-11,y-25,24,4,'#4b2d2a');b(x-11,y-24,24,2,'#e3aa61');
        b(x-1,y-22,3,5,'#a76734');
        oval(g,u,y-15,6,6,'#542d1a');oval(g,u,y-15,5,5,'#ffdf75');
        oval(g,u,y-15,3,3,'#a45d29');oval(g,u,y-15,2,2,'#ffba46');
      }
      const hitY=y-(gong?10:12);
      b(u+2-4*beat,hitY,7,1,'#51281e');b(u+1-4*beat,hitY-2,3,4,'#e6422c');
      if(!a.grain){bundle(b,x-4,y);bundle(b,x+5,y+1)}
      if(!a.cover)continue;
      const px=a.cover.x*U,py=a.cover.y*U;
      oval(g,px,py,13,6,'#cfe69867');
      if(mapArt.draw(g,'避险亭',px,py+2,28))continue;
      for(let i=-11;i<=11;i++){
        const yy=py-18+Math.abs(i)*.45;
        b(px+i,yy,1,6,'#253f3f');b(px+i,yy+1,1,3,i%4?'#56b6ad':'#b7f7ce')
      }
      for(const i of [-9,9])b(px+i,py-9,2,11,'#835536')
    }
  }
  function beast(ctx,p,b,x,y,t,moving){
    const stride=Math.sin(t*13+p.uid);
    const feet=y-(moving?Math.abs(stride)*.9:0);
    if(mapArt.draw(ctx,p.name,x,feet,19+stride*.22,p.left)){
      const dir=p.left?-1:1;
      if(p.prowl?.grain)bundle(b,x+dir*11,feet-1);
      if(p.prowl?.hidden)for(let i=0;i<4;i++)b(x-dir*(7+i*3),y-5+Math.sin(t*6+i)*3,3,1,'#bde9fc');
      return
    }
    const tiger=p.name==='赤焰虎',wolf=p.name==='噬灵狼',f=p.left?-1:1;
    const hide=tiger?'#d26834':wolf?'#5872a0':'#983968';
    const stripe=tiger?'#ffad4c':wolf?'#8ed3e9':'#e26e83';
    const bob=Math.sin(t*13+p.uid)>0?1:0,y0=y-bob;
    for(let i=0;i<5;i++)b(x-f*(5+i),y0-5-Math.sin(i*.9+t*5)*2,2,3,i===4?stripe:hide);
    for(const i of [-5,3]){b(x+i,y-4+bob,2,4,'#382538');b(x+i+3,y-4-bob,2,4,'#432438')}
    b(x-7,y0-8,15,6,'#332438');b(x-6,y0-7,13,5,hide);
    for(const i of [-4,-1,2])b(x+i,y0-8,2,3,stripe);
    const u=x+f*5;
    b(u-4,y0-10,9,7,'#392036');b(u-3,y0-9,7,5,stripe);
    for(const i of [-3,2]){
      b(u+i,y0-(wolf?14:12),2,wolf?6:4,'#3b2434');b(u+i,y0-10,1,2,hide)
    }
    b(u-3,y0-7,7,2,'#422436');b(u-2,y0-7,1,2,'#ffe91a');b(u+2,y0-7,1,2,'#ffe91a');
    b(u-1+f,y0-5,3,2,'#fff3bf');b(u+f,y0-5,2,1,'#351932');
    if(p.prowl?.grain)bundle(b,u+f*6,y0-1);
    if(p.prowl?.hidden)for(let i=0;i<4;i++)b(x-f*(7+i*3),y-5+Math.sin(t*6+i)*3,3,1,'#bde9fc')
  }
  function actor(p,b,x,y,t){
    const d=p.duty;
    if(d?.repel){
      const f=p.left?-1:1,hit=p.action==='挥火护仓'||p.action==='截回村粮';
      const u=x+f*(hit?9+Math.sin(t*12)*4:7),v=y-(hit?10:15)+Math.sin(t*11)*2;
      for(let i=0;i<10;i++)b(x+(u-x)*i/10,y-4+(v-y+4)*i/10,2,2,'#5e3826');
      b(u-3,v-1,7,3,'#96351e');b(u-2,v,5,1,'#f5cf61');
      for(let i=-3;i<=3;i++){
        const h=6+Math.sin(i+t*13)*2-Math.abs(i);
        b(u+i,v-h,1,h,'#ff5c27');if(Math.abs(i)<3)b(u+i,v-h+2,1,h-2,'#ffe657')
      }
      for(let i=0;i<4;i++)b(u+Math.sin(t*7+i*2)*3,v-5-(t*12+i*6)%10,1,2,'#fff1a4')
    }else if(d?.grain)bundle(b,x+(p.left?6:-6),y-5);
    else if(sheltering(p)&&p.action!=='暂避兽患'){
      b(x-5,y-16,2,4,'#acffea');b(x+6,y-14,2,3,'#defffe')
    }else if(p.job?.rain&&p.job.wait){
      const v=w.village(p.job.rain),xx=v.farm.x*U,yy=v.farm.y*U;
      if(!mapArt.draw(g,'雨云',xx+Math.sin(t)*2,yy-21+Math.cos(t),38))for(let i=-2;i<=2;i++){
        const x0=xx+i*6+Math.sin(t*3+i)*2;
        oval(g,x0,yy-28+Math.abs(i)*2,8,5,'#36587c');
        oval(g,x0,yy-30+Math.abs(i)*2,7,4,i%2?'#bddcec':'#87c6de')
      }
      for(let i=0;i<31;i++){
        const h=(t*38+i*13)%25;
        b(xx-18+i*23%37-h*.14,yy-23+h,1,3,i%2?'#a8f8ff':'#e0fffc')
      }
    }
  }
  return {sheltering,active,target,role,verb,detail,draw,beast,actor}
})();

;
'use strict';
// One shared catalogue for preview, world preferences and the exhibition.
const powerView=(()=>{
  const palette={金:'#ffe194',木:'#90efbd',水:'#9eeaff',火:'#ffae90',土:'#e3bafa'};
  function origin(p,a){
    if(a.cost)return w.powerOrigin(p,a.rank);
    return p.rank>=a.rank?'传承':''
  }
  function entry(p,back){
    const list=w.powers(p),choice=w.chosenPower(p);
    const detail=choice?'专修 · '+choice.name:list.length?'临阵自选 · 可用 '+list.length+' 式':'炼虚起可用 · 查看十五境';
    btn('<span>境界神通<small>'+detail+'</small></span><span>查看 ›</span>',()=>open(p,back),'smithRow powerEntry').id='roadPowers'
  }
  function open(p,back,select){
    if(w.person(p.uid)!==p||p.beast||p.home){back();return}
    const active=w.chosenPower(p),known=w.powers(p),v=w.edition(p);
    const art=w.powerRule(select)||active||w.powerRule(Math.max(6,p.rank));
    show('powers',p.name+' · 境界神通');
    const again=()=>open(p,back,art.rank);
    const status=origin(p,art),tint=palette[art.kind]||'#ffde96';
    info('<div class="powerLead" style="--tint:'+tint+'"><div class="powerSign">'+art.role+'</div><div><strong>'+art.name+'</strong>'+
      '<small>'+ranks[art.rank]+' · '+(status||'尚未解锁')+(art.cost?' · 耗 '+art.cost+' 灵息':' · 境界传承')+'</small></div></div>'+
      '<p class="powerText">'+art.text+'</p>');
    if(art.cost){
      info('<small>本界已施展 '+(w.records[art.name]||0)+' 次 · 论道试招不计入</small>');
      if(status){
        const chosen=active===art;
        btn(chosen?'取消专修 · 恢复临阵自选':'专修「'+art.name+'」',()=>{
          const ok=w.choosePower(p,chosen?0:art.rank);
          again();if(!ok)note('此刻无法更换神通')
        },'primary').id='focusPower';
        if(p.rank>=10&&p.rank>=art.rank&&v&&v.seal?.rank!==art.rank){
          const inscribe=btn('题入主修功法 · 24 元神',()=>{
            show('powerSeal','仙篆传法');
            info('<div class="era"><b>《'+w.volumeTitle(v)+'》</b><p>'+p.name+'消耗 24 点元神，'+
              (v.seal?'将「'+w.powerRule(v.seal.rank).name+'」换为':'题入')+'「'+art.name+'」。</p><small>另成新本，其他人手中旧本保留。主修此卷至'+ranks[Math.max(6,art.rank-2)]+'即可施展。</small></div>');
            btn('确认题篆',()=>{const ok=w.sealVolume(p,art.rank,v);again();note(ok?'已题入「'+art.name+'」':'情况已变，未消耗元神')},'primary').id='sealAccept';
            btn('返回神通谱',again).id='sealBack'
          });
          inscribe.id='sealPower';inscribe.disabled=!(p.mind?.points>=24)||!!p.job?.captive||!!p.job?.aboard
        }
      }else info('<small>达到'+ranks[art.rank]+'解锁，也可凭主修仙篆或帝脉提前领悟。</small>')
    }else if(art.rank===10&&v?.seal){
      info('<p class="intent">当前仙篆 · '+w.powerRule(v.seal.rank).name+'　'+v.seal.name+'所题</p>')
    }else if(art.rank===20&&p.lines?.[0]?.crest){
      const line=p.lines[0];
      info('<p class="intent">'+line.name+'一脉 · '+w.powerRule(line.crest.rank).name+'　'+line.crest.year+' 年留真</p>')
    }
    if(known.length&&w.canExhibit(p)){
      const rival=w.people.filter(q=>q!==p&&w.canExhibit(q)).sort((a,b)=>b.rank-a.rank||a.uid-b.uid)[0];
      if(rival){
        const trial=status&&art.role==='攻'?'power'+art.rank:'';
        const options=document.createElement('div');options.className='actions powerOptions';
        options.append(btn((trial?'以此起手':'自动试招')+' · '+rival.name,()=>duelView.open(w.duel(p,rival),again,'返回神通谱',trial)));
        options.firstChild.id='powerDuel';
        options.append(btn('自选对手',()=>duelView.pick(p,again)));
        body.append(options)
      }
    }
    info('<div class="powerSummary"><span>'+ranks[p.rank]+' · '+(active?'专修'+active.name:'临阵自选')+'</span><span>灵息 '+(p.spirit||0)+' / '+w.spiritLimit(p)+'</span></div>');
    info('<div class="powerGrid" aria-label="各境神通"></div>');
    for(const a of artsOfHeaven){
      const state=origin(p,a),color=palette[a.kind]||'#ffe4a0';
      const b=btn('<span><small>'+ranks[a.rank]+(active===a?' · 修':state==='仙篆'||state==='帝脉'?' · '+state:'')+'</small>'+a.name+'</span>',()=>open(p,back,a.rank));
      b.dataset.power=a.rank;b.style.setProperty('--tint',color);
      b.classList.toggle('future',!state);b.setAttribute('aria-pressed',String(art===a));
      $('.powerGrid').append(b)
    }
    const timer=at=>at>w.time?'还需 '+(at-w.time)+' 刻':'就绪';
    info('<div class="powerSummary"><span>主动 · '+timer(p.powerAt)+'</span><span>应招 · '+timer(p.reactionAt)+'</span></div>'+
      '<small>主动与应招各冷却 32 刻，遁法同时冷却 96 刻。登仙后受击也有机会还击。专修只限制神通，普通术法照常施放。</small>');
    if(p.lastPower)info('<p class="intent">最近施展 · '+p.lastPower.year+' 年<br>'+w.powerRule(p.lastPower.rank).name+' · '+p.lastPower.detail+'</p>');
    if(art.cost)btn('追看全界施展 · '+art.name,()=>battles(again,art.rank)).id='findPower';
    if(v?.seal)btn('仙篆 · '+w.powerRule(v.seal.rank).name+'　查看原卷',()=>volumePage(v,w.volumeList().find(r=>r.v.id===v.id)?.owners||[])).id='powerBook';
    if(v?.seal)btn('选择传人 · 赐予此卷',()=>passOn(p,v,again)).id='passSeal';
    if(p.lines?.[0]?.crest)btn('查看帝脉 · '+p.lines[0].name,()=>soulView.linePage(p.lines[0].id,again)).id='powerLine';
    btn('返回修真之路',back).id='powerBack'
  }
  function passOn(p,v,back){
    const a=w.powerRule(v.seal.rank),early=Math.max(6,a.rank-2);
    show('powerGrant','仙篆 · '+a.name);
    info('<p>赐卷后改为主修此书。'+ranks[early]+'起可施展「'+a.name+'」，改修其他书后需重新满足境界要求。</p>');
    btn('返回神通谱',back);
    const owners=w.volumeList().find(r=>r.v.id===v.id)?.owners||[];
    const rows=w.people.filter(q=>q!==p&&!q.home&&!q.beast&&!q.job?.captive&&w.person(q.uid)===q&&w.edition(q)?.id!==v.id).map(q=>{
      const earlyUse=q.rank>=early&&q.rank<a.rank&&!w.powerOrigin(q,a.rank);
      return {p:q,earlyUse,search:[q.name,ranks[q.rank],affiliation(q),earlyUse?'提前领悟':''].join(' ')}
    }).sort((a,b)=>Number(b.earlyUse)-Number(a.earlyUse)||b.p.rank-a.p.rank||a.p.uid-b.p.uid);
    forgeView.listView(rows,'搜姓名、宗门、境界或提前领悟',({p:q,earlyUse})=>{
      const t=btn('<span>'+q.name+' · '+ranks[q.rank]+'<small>'+affiliation(q)+'</small></span><span>'+
        (earlyUse?'提前领悟':q.rank<early?'待入'+ranks[early]:'已悟')+' ›</span>',()=>volumePage(v,owners,q),'smithRow');
      t.dataset.transmit=q.uid;return t
    },{},'暂无可授卷的其他修士。')
  }
  function battles(back,n=0){
    const rule=w.powerRule(n),again=()=>battles(back,n);
    show('battles','实战追招');
    info('<div class="powerSummary"><span>灵历 '+w.year+' 年</span><span>全界神通 '+(w.records.神通||0)+' 次</span></div>'+
      '<div class="powerGrid" aria-label="按神通追看实战"></div>');
    const grid=$('.powerGrid');
    function tile(rank,name,count,tint){
      const b=btn('<span>'+name+'<small>'+count+'</small></span>',()=>battles(back,rank));
      b.dataset.seekPower=rank;b.style.setProperty('--tint',tint);
      b.setAttribute('aria-pressed',String(rank===n));grid.append(b)
    }
    tile(0,'不限招式','任意神通','#ffe2a6');
    for(const a of artsOfHeaven)if(a.cost)tile(a.rank,a.name,(w.records[a.name]||0)+' 次',palette[a.kind]);
    tile('clash','三境交手','仙王及以上','#ffe2a6');
    const known=rule?w.people.filter(p=>w.powerOrigin(p,n)&&(!w.chosenPower(p)||p.pathArt===n)).length:0;
    info(n==='clash'?'<p class="powerText">只看仙王、仙尊和仙帝之间的神通对决。当前有 '+w.people.filter(p=>w.sovereign(p)).length+' 位在世。友好切磋可在修真之路回看。</p>':rule?'<p class="powerText">'+ranks[n]+' · '+rule.name+' · 耗 '+rule.cost+' 灵息<br>'+rule.text+'</p>'+
      '<small>'+(known?'已悟且未专修他式 '+known+' 人':'还没有可用此招的修士，需先突破或获得传承。')+'</small>':
      '<p class="powerText">点选一式，追到下一位出手的修士。次数来自真实战斗，不含论道试招。</p>');
    btn('追看下一次 · '+(n==='clash'?'三境交手':rule?.name||'任意神通'),()=>ascendView.trackPower(n,again),'primary').id='seekCast';
    info('<small>全世界同步快进，遇到目标招式或满 120 年即暂停。可中途停止，已过的时间会保留。</small>');
    btn('返回',back).id='battleBack'
  }
  return {open,entry,battles}
})();

;
'use strict';
// The journey page reads ordinary people and jobs. The camera's stop conditions
// live here only, so loading a save never resumes accelerated time.
const ascendView=(()=>{
  const banner=(a,b)=>'<span><strong>'+a+'</strong><small>'+b+'</small></span>';
  const title=p=>p.rank===20?'开坛讲道':'冲击'+ranks[p.rank+1];
  const progress=p=>Math.min(100,Math.floor(p.xp*100/w.need(p)));
  const alive=p=>w.person(p.uid)===p;
  function entry(){
    const best=w.people.reduce((n,p)=>p.beast||p.home?n:Math.max(n,p.rank),0);
    btn(banner('修真之路','化神至仙帝 · 在世最高 '+ranks[best]),()=>directory(),'roadHero').id='ascendRoad'
  }
  function directory(state={}){
    show('road','修真之路');
    const people=w.people.filter(p=>!p.beast&&!p.home&&alive(p))
      .sort((a,b)=>b.rank-a.rank||progress(b)-progress(a)||a.uid-b.uid);
    const count=rank=>people.filter(p=>p.rank>=rank).length;
    info('<div class="roadHero">'+banner('灵历 '+w.year+' 年','化神及以上 '+count(5)+' 人 · 仙帝 '+count(20)+' 人')+'</div>');
    info('<p>点选一人，追到下次突破。登仙后仍在山海修行，渡过九重帝劫，方成仙帝。</p>');
    btn('<span>实战追招<small>全界施展神通 '+(w.records.神通||0)+' 次</small></span><span>选招观战 ›</span>',()=>powerView.battles(()=>directory(state)),'smithRow powerEntry').id='roadBattle';
    btn('三境试招 · 仙王、仙尊、仙帝',()=>duelView.study(()=>directory(state))).id='roadCompare';
    btn('天榜 · 天赐与生死斗',()=>rivalView.board('power',()=>directory(state))).id='roadTop';
    duelView.latest(()=>directory(state));
    const trial=people.filter(p=>p.job?.trial);
    if(trial.length)btn('正在渡劫 · '+trial.length+' 人',()=>directory({query:'正在渡劫'}),'primary').id='roadTrials';
    if(w.immortals.length)btn('飞升录 · 历代 '+w.records.飞升+' 人',()=>archive()).id='roadArchive';
    const rows=people.map(p=>({p,search:[p.name,ranks[p.rank],w.sect(p.team)?.name||'散修',p.job?.trial?'正在渡劫':''].join(' ')}));
    forgeView.listView(rows,'搜姓名、境界或宗门',({p},remember)=>{
      const el=btn('<span>'+p.name+' · '+ranks[p.rank]+'<small>'+affiliation(p)+' · '+p.age+' 岁</small></span>'+
        '<span>'+(p.job?.trial?w.trialRule(p).title:title(p))+'<small>'+(p.job?.trial?wave(p):progress(p)+'%')+' ›</small></span>',
        ()=>{const last=remember();person(p,()=>directory(last))},'smithRow');
      el.dataset.road=p.uid;return el
    },state,'还没有修士。可以在地图上为一名凡人赐福。');
    btn('返回山海志',journal)
  }
  function archive(state={}){
    show('roadArchive','历代飞升录');
    if(w.records.飞升>w.immortals.length)info('<small>收录在世仙人与最近飞升者，共 '+w.immortals.length+' 人。</small>');
    const rows=w.immortals.map(a=>({a,search:[a.name,ranks[a.rank],w.sect(a.team)?.name].join(' ')}));
    forgeView.listView(rows,'搜姓名、登临境界或宗门',({a},remember)=>{
      const p=w.person(a.uid),live=p&&p.soul===a.soul&&p.rank>=10;
      const label=a.rank?ranks[a.rank]+' · '+a.reached+' 年':'旧录';
      const el=btn('<span>'+a.name+'<small>'+a.year+' 年飞升</small></span><span>'+label+
        '<small>'+(live?'查看此人 ›':a.rank?'已故':'已飞升')+'</small></span>',()=>{const last=remember();person(p,()=>archive(last))},'smithRow');
      el.disabled=!live;return el
    },state);
    btn('返回修真之路',()=>directory())
  }
  function wave(p){return '已历 '+Math.floor(p.job.pulse/16)+' / '+w.trialRule(p).waves+' 重'}
  function ladder(p){
    return '<div class="roadPath">'+ranks.slice(1).map((r,i)=>{
      const k=i+1,y=p.breakYears?.[k];
      return '<div class="'+(k===p.rank?'here':k<p.rank?'past':'')+'">'+r+
        '<small>'+(y?y+' 年':k===p.rank?'当前':k<p.rank?'已过':peaks[i]?peaks[i].waves+' 重劫':'第 '+k+' 境')+'</small></div>'
    }).join('')+'</div>'
  }
  function trial(p,back){
    const j=p.job,{rule,guards,chance,shelter,pill,choice}=w.trialInfo(p);
    const bonus=[j.high?'高峰 +4%':'平地',guards+' 人护法 +'+5*guards+'%',pill?'凝窍丹 +12%':''].filter(Boolean);
    const risk=j.protection==='safe'?'失手时由元神护命，保留半数修为':shelter?'同族在场，失手可耗四份族产护命':
      '失手清空修为、损失 '+rule.hurt+' 气血'+(p.hp<=rule.hurt?'，足以致命':'');
    info('<div class="roadTrial"><b>'+rule.title+' · '+wave(p)+'</b><p>'+j.name+' · 预计成功率 '+Math.round(chance*100)+'%<br>'+
      bonus.join(' · ')+'<br>'+risk+'。'+(choice?'已选「'+choice.title+'」。':'')+'</p></div>');
    if(choice)return;
    info('<small>元神 '+(p.mind?.points||0)+' 点 · 每劫只可选一次，护法与丹药按最后一刻结算。</small><div id="roadChoices" class="actions"></div>');
    for(const [key,option] of Object.entries(protections)){
      const b=btn('<span>'+option.title+' · '+option.cost+' 点<small>'+(option.bonus?'成功率 +12%，上限 99%':'失手保命，留一半修为')+'</small></span>',()=>{
        const ok=w.protectTrial(p,j,key);
        person(p,back,ok?option.title+'已生效，消耗 '+option.cost+' 点元神。':'情况已变，未消耗元神。')
      });
      b.dataset.protect=key;b.disabled=!(p.mind?.points>=option.cost)||!!option.bonus&&chance>=.99;
      $('#roadChoices').append(b)
    }
  }
  function person(p,back=()=>directory(),message=''){
    show('roadPerson',p.name+' · 修真之路');
    if(message)info('<p class="roadResult" role="status">'+message+'</p>');
    const live=alive(p),rank=ranks[p.rank],active=live&&p.job?.trial,rule=w.trialRule(p);
    info('<div class="roadHero">'+banner(rank+(live&&p.rank<20?' → '+ranks[p.rank+1]:''),p.age+' / '+w.lifespan(p)+' 岁 · 术法 '+(p.arts?.length||0)+' / '+w.capacity(p))+'</div>');
    if(live){
      info('<div class="row"><span>'+(p.rank===20?'讲道积累':'修为')+' '+Math.min(Math.floor(p.xp),w.need(p))+' / '+w.need(p)+'</span>气血 '+Math.ceil(p.hp)+'</div>'+
        '<progress value="'+p.xp+'" max="'+w.need(p)+'"></progress>');
      if(active)trial(p,back);
      else if(p.rank===20)info('<p>帝泽 · 积满后开坛讲道，附近最多五名弟子、子女或同门可得两成修为和 12 点元神，周围灵气回升。听道人也有机会承得仙篆注本。</p>');
      else if(w.summitFull(p))info('<p>化神席满，修为圆满后候位。化神晋入炼虚或陨落时腾出名额。</p>');
      else if(rule)info('<p>圆满后登峰，需渡'+rule.waves+'重'+rule.title+'。'+(p.rank===9?'登仙后留世，洞府开放为仙府。':'可在登峰时消耗元神护道。')+'</p>');
      else info('<small>当前破境率 '+(p.rank<2?100:Math.round(Math.min(.99,w.odds(p)+(w.pillReady(p)?.12:0))*100))+'%'+(p.rank>=6?' · 失手保留半数修为':'')+'</small>');
      btn(active?'观劫 · 追到结果':p.rank===20?'追至下一次讲道':'追至下一境 · '+ranks[p.rank+1],()=>chase(p,back),'primary').id='roadGo';
      btn('天赐 · 生死斗',()=>rivalView.gift(p,()=>person(p,back))).id='roadGift';
      const nextPeak=Object.keys(peaks).map(Number).find(k=>k>p.rank);
      if(!rule&&nextPeak)btn('连续追至'+peaks[nextPeak].title,()=>chase(p,back,nextPeak)).id='roadPeak';
      info('<small class="roadHint">'+(active?'观劫时全世界以 4 倍速推进，结算后暂停。':p.rank===20?'全世界同步快进，讲道或陨落后暂停。':'全世界同步快进，抵达目标、登峰或陨落后暂停。')+'</small>')
    }
    if(live)powerView.entry(p,()=>person(p,back));
    if(p.rank===20&&p.lastHearers?.length){
      info('<h3>'+p.lastSermon+' 年 · 座下听道人</h3><div id="roadHearers" class="actions"></div>');
      for(const a of p.lastHearers){
        const q=w.person(a.uid),same=q&&q.soul===a.soul;
        const b=btn(a.name+' · '+(same?ranks[q.rank]+' ›':'已离世'),()=>person(q,()=>person(p,back)));
        b.disabled=!same;$('#roadHearers').append(b)
      }
    }
    info(ladder(p));
    if(live)btn('在地图追踪',()=>trackPerson(p)).id='roadMap';
    btn('身世 · 经历 · 传承',()=>biography(p));
    btn(back.label||'返回名录',back).id='roadBack'
  }

  let run;
  function chase(p,back,peak){
    if(!followAccess.enabled)return assist.run('追境观劫',()=>chase(p,back,peak));
    if(!alive(p))return note('当事人已离场');
    select(0);center(p);scale=clamp(scale,10,Math.max(10,Math.min(14,height/66)));
    show('roadRun',p.name+' · '+(peak?'追至'+peaks[peak].title:p.job?.trial?w.trialRule(p).title:title(p)),false);
    focus=p;following=true;
    run={p,back,peak,rank:p.rank,soul:p.soul,trial:p.job?.trial?p.job:null,sermon:p.lastSermon,start:w.year};
    info('<div id="roadRun"></div>');
    btn('暂停查看',()=>finish(run.result||'已暂停追踪。')).id='roadStop';
    paused=false;dtSum=0;refresh()
  }
  // Share the road's time controls. Observe the ordinary tick after it resolves,
  // without choosing a caster, changing a preference or scheduling combat.
  function trackPower(rank,back){
    if(!followAccess.enabled)return assist.run('实战追招',()=>trackPower(rank,back));
    select(0);
    show('roadRun','追看 · '+(rank==='clash'?'三境交手':w.powerRule(rank)?.name||'任意神通'),false);
    run={seek:rank,start:w.time,back};
    info('<div id="roadRun"></div>');
    btn('停止追看',()=>{paused=true;dtSum=0;back();refresh()}).id='roadStop';
    paused=false;dtSum=0;refresh()
  }
  function battleStep(){
    const {seek,back,start}=run,fx=w.powerMoment(seek);
    if(!fx&&w.time-start<120*16)return false;
    dtSum=0;paused=true;
    run.result=true;run.fx=fx;
    body.innerHTML='';
    if(fx){
      const p=w.person(fx.source),a=w.powerRule(fx.power);
      const pair=w.exchangeFor(fx),strike=pair?.[0]||fx;
      center({x:(strike.x+strike.fromX)/2,y:(strike.y+strike.fromY)/2});
      scale=clamp(Math.min(width,height)/25,10,19);
      cx+=width>620?135/scale:0;cy+=width>620?0:height*.09/scale;
      $('h2').textContent=a.name+' · '+w.year+' 年';
      const who=a=>ranks[a.realm]+' · '+a.caster;
      const label=a=>(a.origin==='已悟'?'':a.origin+' · ')+w.powerRule(a.power).name;
      const target=fx.against?' ← '+fx.against:fx.heal?'':' → '+(fx.opponentRank>=18?ranks[fx.opponentRank]+' · ':'')+fx.target;
      const match=pair?'<b>'+who(pair[0])+' → '+who(pair[1])+'</b><small id="exchange">'+
        label(pair[0])+' → '+label(pair[1])+'</small>':'<b>'+who(fx)+target+'</b>';
      const power=pair?.[0]||fx;
      const result=power.force?'<small>首击失血 '+power.loss.toFixed(1)+(power.force===1?'':' · 境界 ×'+power.force.toFixed(2))+'</small>':'';
      info('<div id="battleResult" role="status">'+match+result+'<p class="roadResult">'+
        fx.detail+'　'+fx.caster+'余 '+fx.spirit+' 灵息</p></div>');
      if(p)btn('跟随'+fx.caster+'看后续',()=>{
        window.sceneWatch.start(p);paused=false;speed=1;dtSum=0;refresh()
      },'primary').id='battleFollow'
    }else info('<p id="battleResult" role="status">已过 120 年，尚未遇到这招。世界已暂停。</p>');
    info('<div id="battleOptions" class="actions"></div>');
    const next=btn('继续追看',()=>trackPower(seek,back)),choose=btn('返回选招',back);
    next.id='battleNext';choose.id='battleChoose';$('#battleOptions').append(next,choose);
    refresh();return true
  }
  function stop(){if(run?.seek!=null)dtSum=0;run=null}
  function finish(message){
    const {p,back,soul}=run;
    stop();dtSum=0;paused=true;following=false;
    if(p.soul!==soul){
      show('roadPerson','追踪结束');info('<p>此人遭到夺舍，原来的修行已经中断。</p>');btn('返回名录',back)
    }else person(p,back,message);
    refresh()
  }
  function step(){
    if(!run)return false;
    if(run.seek!=null)return battleStep();
    const {p,soul,rank,trial,sermon,start}=run;
    if(!following||focus!==p||mode!=='roadRun'){stop();return false}
    if(!alive(p)||p.soul!==soul)finish('灵历 '+w.year+' 年，'+p.name+'陨落。');
    else if(p.rank!==rank&&!run.peak){
      const msg='灵历 '+w.year+' 年，'+(trial?'渡过'+peaks[rank].title+'，':'')+
        (p.rank===20?'证道仙帝！':p.rank===10?'飞升登仙，继续留世修行。':'突破至'+ranks[p.rank]+'。');
      if(!trial)finish(msg);
      else{
        // Let the last wave and the new form be seen without advancing time.
        run.result=msg;dtSum=0;paused=true;refresh();tone(p.rank===20?880:660);
        const current=run;
        setTimeout(()=>{if(run===current)finish(msg)},1600)
      }
    }
    else if(trial&&p.job!==trial){
      const item=p.life[0];
      finish(item?.year===w.year&&/劫|护住/.test(item.msg)?item.msg:'渡劫中断，当前正在'+p.action+'。')
    }
    else if(!trial&&p.job?.trial)finish('已动身登峰，可在此选择护道。');
    else if(p.lastSermon!==sermon)finish('灵历 '+w.year+' 年，'+p.name+'开坛讲道。');
    else if(w.year-start>=(run.peak?240:60))finish('已过 '+(w.year-start)+' 年，当前仍在'+p.action+'。');
    else return false;
    return true
  }
  function refreshRun(){
    if(!run)return;
    if(run.seek!=null){
      if(!run.result)$('#roadRun').innerHTML='<div class="row"><b>等待修士出手</b>灵历 '+w.year+' 年</div>'+
        '<progress value="'+(w.time-run.start)+'" max="1920"></progress><small>全界同步推进 · 已过 '+Math.floor((w.time-run.start)/16)+' / 120 年</small>';
      return
    }
    const {p,trial}=run;
    if(run.result){
      $('#roadRun').innerHTML='<p class="roadResult">'+run.result+'</p>';
      $('#roadStop').textContent='查看结果';return
    }
    $('#roadRun').innerHTML='<div class="row"><b>'+ranks[p.rank]+' · '+p.action+'</b>'+(trial?wave(p):progress(p)+'%')+'</div>'+
      '<progress value="'+(trial?trial.pulse:Math.min(p.xp,w.need(p)))+'" max="'+(trial?w.trialRule(p).waves*16:w.need(p))+'"></progress>'+
      '<small>灵历 '+w.year+' 年 · 气血 '+Math.ceil(p.hp)+(trial?' · 成功率 '+Math.round(w.trialInfo(p).chance*100)+'%':run.peak?' · 已追 '+(w.year-run.start)+' 年':' · 每六十年停一次')+'</small>'
  }
  return {entry,directory,person,step,stop,refreshRun,banner,wave,trackPower,get moment(){return run?.fx},get rate(){return followAccess.enabled&&run&&!run.result?(run.trial?4:24):0}}
})();

;
'use strict';
// One modal above the existing page. It never replaces the current panel or
// toggles the player's pause setting. Only the initiating action can resume.
const assist=(()=>{
  const $=s=>document.querySelector(s);
  const dialog=document.createElement('dialog');
  dialog.id='assist';dialog.className='bar';dialog.setAttribute('aria-labelledby','assistTitle');
  dialog.innerHTML=`
    <div class="heading"><h2 id="assistTitle"></h2><button aria-label="关闭关注提示" id="assistClose">×</button></div>
    <div class="perks">
      <p><b>免费版</b>　1× 不限年数，可暂停和存档</p>
      <div>关注 UP 主，解锁辅助工具</div>
      <p class="assistList"><b>2× · 5× · 10× 倍速</b><br>自动观世 · 人物追踪 · 随行跟拍<br>追境观劫 · 实战追招 · 跟船追货<br>转世寻人 · 法则倍率</p>
      <small id="assistStatus" role="status"></small>
    </div>
    <div class="assistActions">
      <button id="assistGo">去关注 UP 主</button><button id="assistCheck">重新核验</button>
    </div>
    <button id="assistBack">继续免费游玩</button>`;
  document.body.append(dialog);
  const title=$('#assistTitle'),status=$('#assistStatus'),go=$('#assistGo'),check=$('#assistCheck');
  let action=null,serial=0,returning=false,holding=false;
  function reflect(enabled){
    document.body.classList.toggle('freePlay',!enabled);
    $('#speed').title=enabled?'切换时间速度':'关注 UP 主解锁 2×、5×、10×';
    $('#speed').setAttribute('aria-label',$('#speed').title);
    $('#watch').title=enabled?'自动跟随正在发生的事':'关注 UP 主解锁自动观世';
    $('#watch').setAttribute('aria-label',enabled?'观世':'观世，关注 UP 主解锁');
    const entry=$('#assistEntry');
    if(entry)entry.textContent=enabled?'关注版 · 辅助工具已解锁':'关注解锁 · 倍速与辅助工具'
  }
  function dismiss(){
    if(!followAccess.enabled)followAccess.invalidateRequest();
    serial++;action=null;returning=false;dialog.close()
  }
  async function verify(){
    const token=++serial;
    returning=false;go.hidden=true;check.disabled=true;
    check.textContent='核验中…';status.textContent='正在核验 B 站关注状态…';
    const result=await followAccess.verify();
    if(!result||token!==serial||!dialog.open)return;
    if(result.ok){
      const next=action;
      dismiss();note('已解锁全部辅助');
      next?.();return
    }
    check.disabled=false;
    const failed='error' in result;
    go.hidden=failed;
    status.textContent=failed?platform.follow.explain(result.error):'关注 UP 主后，返回这里核验。';
    check.textContent=failed?'重新核验':'已关注，重新核验'
  }
  function open(feature,run){
    if(dialog.open)return;
    const world=w;
    action=run?()=>{if(world===w)run()}:null;
    title.textContent=feature?'关注解锁'+feature:'关注版辅助';
    fingers.clear();
    dialog.showModal();
    verify()
  }
  go.onclick=async()=>{
    const token=serial;
    returning=true;
    try{await platform.follow.navigate()}
    catch{
      if(token===serial)status.textContent='请在 B 站作品页点击 UP 主头像，关注后回来核验。'
    }
  };
  check.onclick=verify;
  $('#assistBack').onclick=$('#assistClose').onclick=dismiss;
  dialog.oncancel=e=>{e.preventDefault();dismiss()};
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
  };
  dialog.onkeydown=e=>e.stopPropagation();
  function run(feature,fn){
    if(dialog.open)return;
    if(holding)return note('正在重新核验关注状态…');
    if(followAccess.enabled)return fn();
    open(feature,fn)
  }
  function menuEntry(){
    btn('',()=>followAccess.enabled?note('全部辅助已解锁'):open()).id='assistEntry';
    reflect(followAccess.enabled)
  }
  // A return from the author's space, account switch or bfcache restore must
  // never consume a result requested before leaving the page.
  function suspend(){
    followAccess.invalidateRequest();holding=followAccess.enabled;
    if(dialog.open)returning=true
  }
  async function resume(){
    if(document.hidden)return;
    if(returning&&dialog.open)return verify();
    if(holding&&await followAccess.verify())holding=false
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
  addEventListener('pagehide',suspend);
  addEventListener('pageshow',e=>{if(e.persisted)resume()});
  addEventListener('focus',()=>{if(returning||holding)resume()});
  setInterval(()=>{if(followAccess.enabled&&!document.hidden)followAccess.verify()},300000);
  followAccess.onChange(reflect);
  reflect(false);
  if(platform.follow.available())followAccess.verify();
  return {run,menuEntry,get canObserve(){return followAccess.enabled&&!holding},
    observeHint:'关注后可开启自动观世。',
    lifeHint:'已暂停。免费版按 1× 寿元演化，原倍率已保留。',
    lockHint:'已恢复 1×，辅助工具已锁定',
    restoreHint:'已暂停。核验关注后沿用存档寿元，免费版按 1× 寿元演化。',
    lawHint:'<small class="freeHint">修炼、寿元和门人增长的基础倍率为 1×，与地图播放速度独立。关注后可调整这三项并使用预设。</small>',
    trialHint:'<small class="freeHint">关注 UP 主后可自动跟拍、切换倍速。</small>',
    rate:followAccess.rate,
    get blocked(){return dialog.open||holding}}
})();

;
'use strict';
// Screen-space effects share the world's transform. All endpoints come from
// the live cast or its immutable impact record. No combat rolls in the view.
const fieldView=(()=>{
  const tau=2*Math.PI,{cos,sin}=Math;
  const tint=['#8fffe8','#b0baff','#ff984d','#ffcd75'];
  const dark=['#077473','#503bb6','#a93120','#89392f'];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const radiant=(x,y,size,inner,outer)=>{
    const fill=g.createRadialGradient(x,y,0,x,y,size);
    fill.addColorStop(0,inner);fill.addColorStop(1,outer);
    g.fillStyle=fill;g.fillRect(x-size,y-size,size*2,size*2)
  };
  const fighting=p=>p.job?.duelField||p.conjure||p.dread||p.job?.quest||
    p.action==='斗法'||p.action==='寻仇'||p.action==='噬魂'||p.action==='冲拳'||p.action==='破盾近击';
  let lead,busy=false,swarm=false;
  function begin(p){
    lead=p;
    busy=!!(p&&(fighting(p)||w.rival?.chosen&&w.destined(p)||p.unleashed!=null&&w.time-p.unleashed<14));
    swarm=busy&&w.fx.length>18
  }
  function quiet(p){
    return busy&&p!==lead&&!fighting(p)&&dist(p,lead)<14&&!p.beast
  }
  function suppress(fx){
    if(!busy||fx.source===lead.uid||fx.actor===lead.uid||fx.type==='命技'||fx.type==='神通'||fx.type==='天雷')return false;
    if(Math.abs(fx.x-lead.x)>14||Math.abs(fx.y-lead.y)>14)return false;
    if(fx.type==='术')return swarm&&!fx.power&&fx.targetId!==lead.uid;
    return fx.type!=='击'&&fx.type!=='破宗'&&fx.type!=='破阵'
  }
  function subject(){
    if(window.mandateView?.active)return w.chosenOne();
    if(window.rivalView?.live&&w.rival)return w.rivalActor(w.rival.pair[0])
  }
  function follow(p,q,bottom,dt,top){
    const box=mapLife.hudRect(),left=box.left,right=box.right;
    const low=Math.min(box.bottom,bottom||box.bottom);
    top=Math.max(box.top+4,top??box.top+60);
    const heightLeft=Math.max(90,low-top);
    const a=p.conjure||q||p,dx=Math.abs(p.x-a.x),dy=Math.abs(p.y-a.y);
    const room=p.conjure?a.radius*2+9:w.rival?.pack?37:25;
    const zoom=Math.min(12,(right-left)/(dx+room),heightLeft/(dy+room*.85+4));
    const k=!dt||reduce.matches?1:1-Math.exp(-dt*7);
    scale+=(Math.max(minScale*.84,zoom)-scale)*k;
    cx+=((p.x+a.x)/2+(width-right-left)/(2*scale)-cx)*k;
    cy+=((p.y+a.y)/2+(height-low-top)/(2*scale)-2.3-cy)*k
  }
  function visible(a,r){
    return Math.abs(a.x-cx)*scale<width/2+r&&Math.abs(a.y-cy)*scale<height/2+r
  }
  function ring(x,y,r,stroke,line=1.5){
    g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=stroke;g.lineWidth=line;g.stroke()
  }
  function seal(a,k){
    const x=X(a.x),y=Y(a.y),r=a.radius*scale,c=tint[a.art];
    g.save();g.translate(x,y);g.rotate(k*.35);
    radiant(0,0,r,dark[a.art]+'12',dark[a.art]+'6a');
    ring(0,0,r,'#18262bae',4);ring(0,0,r,c);
    ring(0,0,r*(.1+.84*k),'#fff8ccbf',2);
    g.setLineDash([Math.max(2,r*.16),Math.max(2,r*.07)]);
    ring(0,0,r*.91,c,2);g.setLineDash([]);
    g.strokeStyle=c;g.lineWidth=1.5;g.fillStyle='#fffae4';
    for(let i=0;i<8;i++){
      g.rotate(tau/8);g.beginPath();g.moveTo(0,-r*.84);
      g.lineTo(r*.036,-r*.98);g.lineTo(0,-r*1.05);g.lineTo(-r*.036,-r*.98);
      g.closePath();g.fill();g.stroke()
    }
    g.restore()
  }
  function ground(){
    g.save();g.setTransform(dpr,0,0,dpr,0,0);
    for(const p of w.people){
      const a=p.conjure;
      if(a&&visible(a,a.radius*scale))
        seal(a,Math.min(1,(w.time+dtSum-a.at)/(a.land-a.at)))
    }
    const p=subject(),q=p&&w.rivalTarget(p);
    if(p&&q&&dist(p,q)>18){
      const a=w.rival.meet;
      g.setLineDash([6,6]);g.lineWidth=2;g.strokeStyle='#fff3bdc9';
      g.beginPath();g.moveTo(X(p.x),Y(p.y));
      if(a&&(!p.job.arrived||!q.job.arrived))g.lineTo(X(a.x),Y(a.y));
      g.lineTo(X(q.x),Y(q.y));g.stroke();g.setLineDash([]);
      for(const a of [p,q]){ring(X(a.x),Y(a.y),11,'#243435',4);ring(X(a.x),Y(a.y),11,'#fff2a8',2)}
    }
    g.restore()
  }
  function slash(x,y,u,v,color,weight=2){
    g.strokeStyle=color;g.lineWidth=weight;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function sword(x,y,t,r,i){
    const f=Math.min(1,t*4),h=clamp(r*.56,34,79);
    g.save();g.translate(x+h*.66*(1-f),y-h*2*(1-f));g.rotate(.34+sin(i*5)*.22);
    const trail=g.createLinearGradient(0,-h*1.8,0,0);
    trail.addColorStop(0,'#dbfffa00');trail.addColorStop(1,'#5ffeebdc');
    slash(0,0,0,-h*1.8,trail,6);
    g.beginPath();g.moveTo(0,2);g.lineTo(-3,-h*.68);g.lineTo(3,-h*.68);g.closePath();
    g.fillStyle='#fcfff1';g.fill();g.strokeStyle='#087a78';g.lineWidth=1;g.stroke();
    slash(0,-h*.7,0,-h*.92,'#245565',3);
    slash(-5,-h*.71,5,-h*.71,'#ffe692',2.4);
    g.restore()
  }
  function lightning(x,y,t,r,i){
    const h=clamp(r*1.8,64,212);
    g.beginPath();g.moveTo(x,y);
    for(let j=1;j<11;j++){
      const dx=h*(.065*sin(3*i+j*8+Math.floor(t*10))+.14*j/10);
      g.lineTo(x+dx,y-j*h/10)
    }
    g.strokeStyle='#5842bfab';g.lineWidth=7;g.stroke();
    g.strokeStyle='#e5f6ff';g.lineWidth=2.5;g.stroke();
    radiant(x,y,18,'#fcfff7dd','#c1bcff00')
  }
  function fire(x,y,t,r,i){
    const a=sin(Math.PI*Math.min(1,t*1.25)),h=clamp(r*.52,19,66)*a;
    const dx=sin(i+t*14)*h*.24;
    for(const [s,c] of [[1,'#bf3114be'],[.82,'#ff7932ea'],[.49,'#ffe677']]){
      g.fillStyle=c;
      g.beginPath();g.moveTo(x-h*s*.31,y);
      g.quadraticCurveTo(x-h*.22*s,y-h*.66*s,x+dx*s,y-h*s);
      g.quadraticCurveTo(x+h*.53*s,y-h*.26*s,x+h*.27*s,y);
      g.closePath();g.fill()
    }
  }
  function meteor(x,y,r,t){
    const f=Math.max(0,1-t*4),h=clamp(r*.28,13,48),u=x+h*5*f,v=y-h*7*f;
    g.save();g.translate(u,v);g.rotate(.61);
    for(let i=0;i<4;i++){
      g.fillStyle=['#c84a2680','#ff6428','#ffb843','#fff1b3'][i];
      g.beginPath();g.moveTo(0,-h*(5-i*.72));
      g.lineTo(h*(1.14-i*.16),0);g.lineTo(-h*(1.14-i*.16),0);g.fill()
    }
    g.fillStyle='#513135';g.beginPath();g.arc(0,0,h*.8,0,tau);g.fill();
    ring(0,0,h*.87,'#ffbd4f',4);g.restore()
  }
  function burst(a){
    const x=X(a.x),y=Y(a.y),r=a.radius*scale,c=tint[a.art],t=a.t;
    g.save();
    if(t<.45)slash(X(a.fromX),Y(a.fromY)-scale*3,x,y,c+'ab',2);
    if(reduce.matches){
      g.globalAlpha=Math.max(0,.85-t);
      ring(x,y,r,c,3);g.restore();return
    }
    if(t<.88){
      const d=clamp((t-.11)*1.7,0,1);
      g.globalAlpha=(1-d)*.85;
      radiant(x,y,r,'#fff6c594',dark[a.art]+'00');
      ring(x,y,r*(.15+d*.85),c,4-d*3);
      ring(x,y,r*(.08+d*.72),'#fff8ce',1)
    }
    if(a.art===3&&t<.36){g.globalAlpha=1;meteor(x,y,r,t)}
    const count=a.art===1?9:18;
    for(let i=0;i<count;i++){
      const n=t-.017*i;
      if(n<0||n>1.1)continue;
      const theta=i*2.4,rad=r*Math.sqrt(i/count)*.92;
      const dst=a.targets[i];
      const u=dst?X(dst.x):x+cos(theta)*rad,v=dst?Y(dst.y):y+sin(theta)*rad;
      g.globalAlpha=clamp(1.55-n*2.6,0,1);
      if(a.art===0)sword(u,v,n,r,i);
      else if(a.art===1&&n<.48)lightning(u,v,n,r,i);
      else if(a.art===2)fire(u,v,n,r,i);
      const d=clamp(n*1.65,0,1);
      g.globalAlpha=1-d;
      const px=x+cos(theta)*r*d,py=y+sin(theta)*r*d-32*sin(d*Math.PI);
      const m=clamp(r*.047,2,7);
      g.fillStyle=a.art===3?'#573530':c;g.fillRect(px,py,m,m);
      g.fillStyle='#fff6cb';g.fillRect(px,py,m*.6,m*.5)
    }
    g.restore()
  }
  function label(a,s,line,y,alpha=1){
    const r=mapLife.hudRect(),max=r.right-r.left-22;
    g.save();g.globalAlpha=alpha;g.font='bold 14px "Microsoft YaHei",sans-serif';
    const span=Math.min(max,g.measureText(s).width+28),x=clamp(X(a.x),r.left+span/2+7,r.right-span/2-7);
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#102d32ed';g.strokeStyle=line;g.lineWidth=1.4;
    drawLabelBox(g,x-span/2,y-14,span,28,6);
    g.fillStyle='#fff4cc';g.fillText(s,x,y+.5,span-12);
    g.restore()
  }
  function foreground(){
    let chosen;
    const watched=window.sceneWatch?.subject||subject();
    g.save();g.lineCap='round';
    for(const p of w.people){
      const a=p.conjure;
      if(a&&visible(a,a.radius*scale)){
        const u=X(p.x),v=Y(p.y)-scale*5;
        slash(u,v,X(a.x),Y(a.y),tint[a.art]+'ae',1.7);
        ring(u,v,Math.max(6,scale*2),tint[a.art],1.8);
        if(!chosen||p===watched)chosen=a
      }
      if(!p.dread||!visible(p,20)||scale<3.4)continue;
      const x=X(p.x),y=Y(p.y)-Math.max(16,scale*6);
      g.fillStyle='#642522';g.fillRect(x-2,y-7,5,10);
      g.fillStyle='#ffcf69';g.fillRect(x-1,y-6,3,5);g.fillRect(x-1,y,3,2)
    }
    let recent;
    for(const a of w.fx){
      if(a.type!=='神通'||!visible(a,a.radius*scale))continue;
      if(a.t<1.38)burst(a);
      if(!recent||a.actor===watched?.uid||recent.actor!==watched?.uid&&recent.at<a.at)recent=a
    }
    const a=recent||chosen;
    if(a&&!window.mapHud?.clean&&!mode){
      const name=fieldArts[a.art].name;
      const owner=recent?a.name:w.people.find(p=>p.conjure===a)?.name;
      const text=owner+' · '+name+(recent?(a.kills?'  斩 '+a.kills+' 人':a.hits?'  击中 '+a.hits+' 人':'  破阵'):'  蓄势');
      const rect=mapLife.hudRect(),ownerY=Y(recent?a.fromY:w.people.find(p=>p.conjure===a)?.y??a.y);
      const y=clamp(Math.min(Y(a.y)-scale*(a.radius+3),ownerY-scale*8-23),rect.top+80,rect.bottom-116);
      label(a,text,tint[a.art],y,recent?clamp((1.55-a.t)*4,0,1):1)
    }
    g.restore()
  }
  return {begin,quiet,suppress,follow,fighting,ground,foreground,subject,get busy(){return busy}}
})();

;
'use strict';
// The trial uses the same World and UI as a regular slot. Its storage is
// quarantined before switching worlds, including pagehide and autosaves.
const thunderToy=(()=>{
  const direct=document.documentElement.hasAttribute('data-leihai')&&location.hash!=='#sandbox';
  let active=direct,loading=false;
  const data={};
  const memory=new Map();
  const temporary={
    getItem:key=>memory.get(key)??null,
    setItem:(key,value)=>memory.set(key,String(value)),
    write(entries){for(const [key,value] of entries)memory.set(key,value)},
    removeItem:key=>memory.delete(key)
  };
  let battle;
  function loadPart(src){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=()=>{script.remove();resolve()};
      script.onerror=()=>{script.remove();reject(Error('战前存档读取失败'))};
      script.src=src;
      document.head.append(script)
    })
  }
  function followEmperor(){
    const hero=w.person(77);
    if(!hero)return note('顾昭宁已离场，可重看试局');
    assist.run('自动跟拍',()=>{
      watcher.start(hero,true,true);
      note('仙帝下山 · 跟随顾昭宁，设置中可返回主沙盒');
      refresh()
    })
  }
  function manual(){
    select(0);
    const gate=w.sect(6);
    if(gate){center(gate);scale=Math.max(minScale,Math.min(7,width/62))}
    paused=false;refresh();
    note('落英阁 · 拖动地图查看，双指缩放')
  }
  function back(){
    if(!direct)return location.reload();
    if(location.pathname.endsWith('/trial.html'))return location.replace('./index.html');
    // A standalone offline replay has no adjacent main page.
    location.hash='sandbox';location.reload()
  }
  async function start(){
    if(loading)return;
    const from=w,entry=document.getElementById('thunderTrial');
    loading=true;
    if(entry){entry.disabled=true;entry.textContent='正在读取战前存档…'}
    try{
      if(!data.realm||!data.people){
        const files=document.querySelector('meta[name="battle-files"]').content.split(' ');
        await Promise.all(files.map(loadPart))
      }
      if(w!==from||entry&&(!entry.isConnected||mode!=='menu'))return;
      const next=World.load(JSON.stringify({...data.realm,people:data.people}));
      Object.defineProperty(next,'noNaturalRifts',{value:true});
      if(next.seed!==85913||next.time!==5212||!next.person(77))throw Error('战前存档不匹配');
      if(!active&&!readError&&!await save(true))return note('保存失败，已留在当前世界');
      if(w!==from||entry&&(!entry.isConnected||mode!=='menu'))return;
      active=true;memory.clear();battle=next;
      enterSlot(slot,next,false);paused=true;dtSum=0;
      if(followAccess.enabled)return followEmperor();
      show('thunderIntro','仙帝下山');
      info('<p>唐知雪即将遇险。你可以守在落英阁山门，或跟随顾昭宁御剑下山。</p><small>试局独立运行，不占用三个世界存档。</small>');
      btn('手动观战 · 1×',manual,'primary').id='thunderManual';
      btn('自动跟拍顾昭宁',followEmperor,'watchTool').id='thunderFollow';
      if(assist.trialHint)info(assist.trialHint);
      btn('返回主沙盒',back).id='thunderBack';
      refresh()
    }catch(error){
      console.error(error);note('战前存档加载失败，请重试')
    }finally{
      loading=false;
      if(entry){entry.disabled=false;entry.textContent='仙帝下山 · 战前试局'}
    }
  }
  if(direct)window.addEventListener('load',start,{once:true});
  function menuEntry(){
    if(!active){
      btn('仙帝下山 · 战前试局',start,'primary').id='thunderTrial';
      return false
    }
    info('<h3>仙帝下山 · 战前试局</h3><p>试局仅在本页暂存，重看或离开后清除，主沙盒的三个存档不受影响。</p>');
    assist.menuEntry();
    if(w.person(77))btn('自动跟拍顾昭宁',followEmperor,'watchTool').id='thunderFollow';
    btn('重看仙帝下山',start,'primary').id='thunderRestart';
    btn('返回主沙盒',back,'row').id='thunderBack';
    btn('音效 · '+(sound?'开':'关'),()=>{sound=!sound;tone();menu()});
    btn('回到地图',close);
    return true
  }
  // Slow down the approach and the actual impact at default speed only.
  function rate(){
    if(w!==battle||speed!==1||w.time>=5290||ascendView.rate)return 0;
    return w.time<5226?2.4:w.time<5256?4.5:w.time<5271?1.15:3
  }
  return {data,get active(){return active},menu:menuEntry,rate,get storage(){return active?temporary:worldSlots}}
})();

;
'use strict';
// The game defines scores. Platform adapters own board IDs and response formats.
const PlayerRanking=(()=>{
  const boards={
    power:{title:'战力榜',unit:'战力',rule:'在世修士中最高的天榜战力',goal:'先让一名凡人踏入炼气境'},
    wins:{title:'战绩榜',unit:'胜场',rule:'单人实战胜场，含俘获，不计切磋',goal:'让修士在实战中取胜'},
    ascent:{title:'飞升榜',unit:'飞升人数',rule:'本世界历代飞升人数之和',goal:'培养一名修士渡劫登仙'}
  };
  const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=0xffffff;
  const ranked=r=>Number.isSafeInteger(r?.rank)&&r.rank>0&&valid(r.score);
  function snapshot(world,slot){
    // A slot has one score, even when a fighter moves or the viewer jumps.
    const maps=world.realms?.maps||[world];
    function first(key){
      let best={score:0,detail:boards[key].goal};
      for(const m of maps){
        const row=m.leaders(key)[0];
        if(row?.value>best.score)best={score:row.value,detail:row.p.name+' · '+m.realm(row.p)}
      }
      return best
    }
    const ascended=maps.reduce((n,m)=>n+(m.records.飞升||0),0);
    return {slot,year:world.year,power:first('power'),wins:first('wins'),
      ascent:{score:ascended,detail:ascended?'灵历 '+world.year+' 年 · 历代登仙':boards.ascent.goal}}
  }
  function localTable(entries,key){
    return entries.filter(s=>s[key].score>0)
      .sort((a,b)=>b[key].score-a[key].score||a.slot-b.slot)
      .map((s,i)=>({id:'slot'+s.slot,rank:i+1,slot:s.slot,nickname:'世界 '+s.slot,
        score:s[key].score,detail:s[key].detail}))
  }
  function explain(e,name='平台'){
    const status=e?.type||e?.status;
    if(Number(e?.code)===307044)return '请求频繁，请稍后再试';
    if(Number(e?.code)===-101||/login|unauth/.test(status))return '请登录'+name+'后再试';
    if(/cancel|denied|reject/.test(status))return '授权已取消，可稍后重试';
    if(status==='offline'||status==='unsupported')return '请在'+name+'内查看玩家排行';
    if(status==='timeout')return '请求超时，请稍后刷新';
    if(status==='invalid')return '榜单数据异常，请稍后刷新';
    return '暂时无法连接'+name+'，请稍后重试'
  }
  function create(api,source,now=Date.now){
    const cache=new Map(),reads=new Map(),sent=new Map();
    let day,writing,session=0,blockedUntil=0,delay=1500;
    function invalidate(key){
      for(const map of [cache,reads]){
        for(const id of map.keys())if(!key||id.startsWith(key+'/'))map.delete(id)
      }
      if(!key){sent.clear();session++}
    }
    function checkDate(){
      // Day, week and all-time reads can be reused throughout a Beijing calendar day.
      const today=Math.floor((now()+8*3600000)/86400000);
      if(today!==day){day=today;invalidate()}
    }
    async function request(fn){
      if(now()<blockedUntil)throw {code:307044};
      try{
        const result=await fn();
        if(now()>=blockedUntil)delay=1500;
        return result
      }catch(e){
        if(Number(e?.code)===307044&&now()>=blockedUntil){
          blockedUntil=now()+delay;
          delay=Math.min(delay*2,60000)
        }
        throw e
      }
    }
    function read(key,period,force=false){
      checkDate();
      const id=key+'/'+period;
      if(reads.has(id))return reads.get(id);
      if(!force&&cache.has(id))return Promise.resolve(cache.get(id));
      const pending=request(async()=>{
        const [list,mine]=await Promise.allSettled([api.list(key,period),api.mine(key,period)]);
        if(Number(mine.reason?.code)===307044)throw mine.reason;
        if(list.status==='rejected')throw list.reason;
        if(!Array.isArray(list.value))throw {type:'invalid'};
        const rows=list.value.filter(ranked).slice(0,30).map(r=>({
          id:r.id||r.nickname||r.rank,rank:r.rank,score:r.score,
          nickname:String(r.nickname||'无名道友').slice(0,60)
        }));
        if(list.value.length&&!rows.length)throw {type:'invalid'};
        const personal=mine.value?.ranked===false?{ranked:false}:ranked(mine.value)?
          {ranked:true,rank:mine.value.rank,score:mine.value.score}:null;
        return {rows,mine:personal,error:personal?null:mine.reason||{type:'invalid'}}
      }).then(data=>{
        // A submit, account change or date rollover may have superseded this read.
        if(reads.get(id)===pending)cache.set(id,data);
        return data
      }).finally(()=>{if(reads.get(id)===pending)reads.delete(id)});
      reads.set(id,pending);
      return pending
    }
    function current(){
      const {world,slot,trial,readError}=source();
      return trial||readError?null:snapshot(world,slot)
    }
    function submitted(key,score){
      checkDate();
      return sent.has(key)&&sent.get(key)>=score
    }
    // Re-read the active world at the action boundary. The UI never supplies a score.
    function submit(key){
      if(writing)return Promise.reject({type:'busy'});
      const score=current()?.[key]?.score;
      if(!valid(score)||submitted(key,score))return Promise.reject({type:'invalid'});
      const owner=session;
      const pending=request(()=>api.submit(key,score)).then(result=>{
        if(!valid(result?.score))throw {type:'invalid'};
        invalidate(key);
        if(owner!==session)throw {type:'expired'};
        sent.set(key,score);
        return result.score
      }).finally(()=>{writing=null});
      writing={key,pending};
      return pending
    }
    return {current,read,submit,submitted,invalidate,get writing(){return writing}}
  }
  return {boards,valid,snapshot,localTable,create,explain}
})();
if(typeof module!=='undefined')module.exports=PlayerRanking;

;
'use strict';
const $=s=>document.querySelector(s);
const svg=(body,size=24)=>'<svg aria-hidden="true" viewBox="0 0 '+size+' '+size+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
// The first ten cells follow the original order of tools. Labels stay in
// the DOM so touch targets, screen readers and shortcuts keep working.
const emblem=id=>'<span aria-hidden="true" class="emblem" style="background-position:'+((id%4)*100/3)+'% '+(Math.floor(id/4)*20)+'%"></span>';
const labels=['观察','凡人','赐福','灵脉','宗门','妖兽','天雷','造陆','化海','秘境'];
const tips=['','点陆地降下五名凡人','点选人物，赐天灵根并助其突破','点陆地生成灵脉，吸引修士争夺','点空地开宗，召来八名弟子','点陆地放出妖兽，附近修士会迎战','点地图降雷，重创范围内的生灵','在地图上拖动画出陆地','拖动化海，宗门与灵脉附近受保护'];
for(const [id,art] of [['seal',11],['menu',18],['book',10],['center',19]]){
  $('#'+id).innerHTML=emblem(art)
}
$('#stats').innerHTML='<span>'+emblem(1)+'<b id="peopleCount"></b></span><span>'+emblem(4)+'<b id="sectCount"></b></span>';
const setReadout=(id,value)=>{
  const node=$(id),text=String(value);
  if(node.textContent!==text)node.textContent=text
};
const nav=$('nav'),canvas=$('#map'),g=canvas.getContext('2d'),panel=$('aside'),body=$('section');
tips.push('点陆地开启秘境，附近修士会赶来争夺');
tips[1]='放下五名凡人，开阔处可建村，灵脉旁可修行';
const speeds=[1,2,5,10];
const pioneerEdition=document.documentElement.hasAttribute('data-pioneers');
const tribeEdition=document.documentElement.hasAttribute('data-tribes');
const kingdomEdition=!thunderToy.active&&!pioneerEdition&&!tribeEdition&&
  (new URLSearchParams(location.search).get('mode')??(document.documentElement.hasAttribute('data-kingdoms')?'kingdoms':''))==='kingdoms';
// Use independent slots so opening this edition never rewrites a linked campaign.
const slotPrefix=humanSlotPrefix+(kingdomEdition?'.kingdoms':tribeEdition?'.tribes':pioneerEdition?'.pioneers':'');
const slotKey=n=>worldSlotKey(n,slotPrefix);
const worldSlots=createSlotStore(slotPrefix,[1,2,3].map(slotKey));
let restoringSlots=!thunderToy.active,switchingSlots=false;
if(restoringSlots)document.body.inert=true;
function freshWorldSeed(previous){
  const seed=Math.floor(Math.random()*4294967296);
  return seed===previous?(seed+1)>>>0:seed
}
function openingSeed(){
  // Recordings can request a particular map, but never replace a saved game.
  const value=new URLSearchParams(location.search).get('seed');
  return value!==null&&/^\d{1,10}$/.test(value)&&Number(value)<=4294967295?Number(value):
    pioneerEdition||tribeEdition?freshWorldSeed():12589
}
const customLifespan=world=>world.laws.life!==2;
let slot=1,readError=false;
let w,tool=0,paused=false,speed=1,mode='',focus=null,following=false,bg,bgRev=-1,tipTimer,sound=true,ac,track=0;
try{
  const active=Number(thunderToy.storage.getItem(slotPrefix+'.active'));
  if([2,3].includes(active))slot=active;
  const raw=thunderToy.storage.getItem(slotKey(slot));if(raw)w=World.load(raw)
}catch{readError=true}
let firstPioneers=!w&&pioneerEdition&&!readError;
if(!w){
  const firstTribes=tribeEdition&&!readError;
  w=new World(openingSeed(),kingdomEdition||firstPioneers||firstTribes);
  if(kingdomEdition)w.startKingdoms();
  else if(firstPioneers)w.scatterMortals();
  else if(firstTribes)w.startTribes(w.tribeList().map(t=>t.key));
}
w.fx=[];
// Avoid resolving a saved expedition during a cold load before the viewer is ready.
if(thunderToy.active||w.rival?.breach||w.mandate?.expedition)paused=true;
let width,height,dpr,scale,minScale,cx=W/2,cy=H/2,dtSum=0,clock=0;
function home(){
  window.riftView?.cancel();
  window.kingdomView?.dismiss();
  if(mode==='roadRun')close();
  window.sceneWatch?.stop();
  cx=W*.49;cy=H*.49;
  scale=Math.max(minScale,Math.min(width/175,height/145));following=false;
  if(width<height){
    cx=149;
    if(width<=540&&height>=520)cy+=Math.min(30,height*.035)/scale
  }else if(width>=960&&height>=570){
    cx=W/2;cy=H*.52;
    scale=Math.max(minScale*.86,Math.min(width/295,height/196))
  }
  if(w.kingdoms){
    const seats=w.sects.filter(s=>s.folk),xs=seats.map(s=>s.x),ys=seats.map(s=>s.y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const room=width<height?Math.max(120,width-162):width-140;
    scale=Math.max(minScale*.78,Math.min(scale,room/(right-left),height/(bottom-top+110)));
    cx=(left+right)/2+(width<height?24/scale:0);cy=(top+bottom)/2+(width<height?16/scale:0)
  }
}
function resize(){
  if(width===innerWidth&&height===innerHeight&&dpr===Math.min(2,devicePixelRatio||1))return;
  width=innerWidth;height=innerHeight;dpr=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  minScale=Math.min(width/(W*.88),height/(H*.89));
  if(!following&&mode!=='roadRun'&&!window.sceneWatch?.active&&!window.clashView?.active&&
     !window.rivalView?.picking&&!window.rivalView?.live&&!qiView.active)home()
}
resize();addEventListener('resize',resize);
const toWorld=(x,y)=>({x:cx+(x-width/2)/scale,y:cy+(y-height/2)/scale});
const X=x=>Math.round((x-cx)*scale+width/2),Y=y=>Math.round((y-cy)*scale+height/2);
function freeLens(){
  window.clashView?.manual();window.rivalView?.manual();window.mandateView?.manual()
}
function zoom(f,x=width/2,y=height/2){
  freeLens();
  if(window.sceneWatch?.subject&&wayfinder.overview)wayfinder.restore();
  let a=toWorld(x,y);scale=clamp(scale*f,minScale*.83,22);
  let b=toWorld(x,y);cx+=a.x-b.x;cy+=a.y-b.y
}
function note(str){let el=$('#tip');el.hidden=false;el.textContent=str;clearTimeout(tipTimer);tipTimer=setTimeout(()=>el.hidden=true,2450)}
function tone(hz=500){
  if(!sound)return;
  try{
    ac=ac||new AudioContext();
    if(ac.state==='suspended')ac.resume();
    let t=ac.currentTime;
    for(let k of [1,1.5]){
      let o=ac.createOscillator(),a=ac.createGain();o.frequency.value=hz*k;o.connect(a).connect(ac.destination);
      let st=t+(k-1)*.12;a.gain.setValueAtTime(.0001,st);a.gain.exponentialRampToValueAtTime(.047,st+.012);a.gain.exponentialRampToValueAtTime(.0001,st+.45);o.start(st);o.stop(st+.46)
    }
  }catch{}
}
function select(i){
  window.riftView?.cancel();
  window.kingdomView?.dismiss();
  window.tribeView?.stop();
  window.spiritView?.clearTool();
  window.mapHud?.reset();
  window.mandateView?.leave();
  window.rivalView?.stop();
  window.clashView?.stop();
  qiView.stop();
  window.sceneWatch?.stop();
  close();tool=i;nav.querySelectorAll('button').forEach((btn,n)=>{btn.classList.toggle('active',i===n);btn.setAttribute('aria-pressed',i===n)});
  $('#hint').hidden=!i;$('#hint').textContent=tips[i];canvas.classList.toggle('using',!!i);
  window.mapHud?.toolLabel(i)
}
labels.forEach((name,i)=>{
  if([3,5,7,9].includes(i))nav.appendChild(document.createElement('i'));
  let button=document.createElement('button');button.innerHTML=emblem(i)+name;button.title=tips[i]||'查看人物与宗门';
  button.onclick=()=>{select(tool===i?0:i);tone(410+i*36)};nav.appendChild(button)
});
function refresh(){
  window.riftView?.refresh();
  window.kingdomView?.refresh();
  window.tribeView?.refresh();
  window.rivalView?.refresh();
  window.mandateView?.sync();
  setReadout('#date',w.year+'年 · '+(w.kingdoms?window.kingdomView?.era()||'五国争霸':w.era.name));
  setReadout('#peopleCount',w.people.filter(p=>!p.beast).length);
  setReadout('#sectCount',w.kingdoms?w.capitals().length:w.sects.filter(s=>!s.ruin).length);
  const pause=$('#pause'),action=paused?'继续':'暂停';
  if(pause.getAttribute('aria-label')!==action){
    pause.setAttribute('aria-label',action);
    pause.innerHTML=svg(paused?'<path fill="currentColor" d="M6 4v16l14-8Z"/>':'<path stroke-width="4" d="M8 5v14M16 5v14"/>')
  }
  const closeBattle=window.rivalView?.closeFight;
  setReadout('#speed',closeBattle&&speed===1?'慢放':assist.rate(ascendView.rate||speed)+'×');
  if(mode==='roadRun')ascendView.refreshRun();
  window.sagaView?.refresh();
  window.spiritView?.refresh();
  if(['person','sect','spring','site','village'].includes(mode))details()
  if(mode==='ship')shipReadout()
}
function locate(ev){
  if(ev.x==null){journal();return}
  close();let p=w.person(ev.id);
  center(p||ev);if(p)inspect(p);else w.effect(ev,'此地')
}
function center(a){cx=a.x;cy=a.y;scale=Math.max(6,scale)}
// In landscape the inspector sits on the right, even on a narrow phone.
// Share the same safe-area centre for manual inspection and live tracking.
function frameInspector(point){
  const safe=mapLife.hudRect();
  cx=point.x+(width-safe.left-safe.right+panel.offsetWidth)/(2*scale);
  cy=point.y+(height-safe.top-safe.bottom)/(2*scale)
}
function show(name,title,modal=true){
  window.riftView?.cancel();
  window.kingdomView?.dismiss();
  window.tribeView?.stop();
  window.mapHud?.reset();
  window.mandateView?.leave();
  window.rivalView?.stop();
  window.clashView?.stop();
  if(mode==='roadRun'){ascendView.stop();following=false}
  qiView.stop();
  window.sceneWatch?.stop();
  $('#tip').hidden=true;
  mode=name;panel.hidden=false;panel.classList.toggle('modal',modal);$('#shade').hidden=!modal;
  $('h2').textContent=title;body.innerHTML='';body.scrollTop=0
}
function close(){ascendView.stop();panel.hidden=true;$('#shade').hidden=true;mode='';focus=null;following=false}
function btn(text,cb,cls=''){
  let el=document.createElement('button');el.innerHTML=text;el.className=cls;el.onclick=cb;body.appendChild(el);return el
}
function info(str){body.insertAdjacentHTML('beforeend',str)}
function trackPerson(p){
  assist.run('人物追踪',()=>{
    if(!w.people.includes(p))return note('当事人已离场');
    select(0);center(p);inspect(p);following=true;details()
  })
}
function inspect(obj){
  focus=obj;following=false;
  show(obj.village?'village':obj.kind?'site':obj.uid?'person':obj.name?'sect':'spring',obj.kind?siteTitle(obj):obj.name||'天地灵脉',false);
  info('<div id="values"></div>');
  if(obj.village){
    btn('村务 · 纳贡与择宗',()=>villageCouncil(obj),'primary');
    btn('查看所有村落',villageBook)
  }else if(obj.kind){
    btn('查看争夺者与传承',()=>{
      if(obj.result?.relic&&forgeView.trace(obj.result.relic))return;
      const winner=w.person(obj.result?.uid);
      if(winner)biography(winner);
      else if(obj.result)opportunities();
      else sitePage(obj)
    },'primary').id='siteOpen';
    btn('天下机缘',opportunities)
  }else if(obj.uid){
    window.sagaView?.person(obj);
    btn('追踪此人',()=>assist.run('人物追踪',()=>{
      following=!following;if(following)center(obj);details()
    }),'primary').id='follow';
    if(obj.wildForm)btn('万灵谱 · 同族与化形',()=>spiritView.book(obj.species)).id='inspectKin';
    if(!obj.beast&&!obj.home)btn('术法树 · 悟招与师承',()=>spiritView.tree(obj)).id='inspectTree';
    if(!obj.beast&&!obj.legion&&!obj.visit)btn(w.destined(obj)?'天命 · 继续观战':'天命 · 选他称帝',()=>mandateView.open(obj),'fateLink').id='inspectFate';
    if(!obj.beast&&!obj.legion)btn('修真之路 · 追至下一境',()=>ascendView.person(obj)).id='inspectRoad';
    if(!obj.beast)btn('天赐 · 改名 · 生死斗',()=>rivalView.gift(obj,()=>inspect(obj))).id='inspectGift';
    btn('观世 · 追看后续',()=>window.sceneWatch.start(obj)).id='watchFrom';
    if(!obj.beast){
      btn('身世 · 经历 · 传承',()=>biography(obj)).id='bio';
      btn('灵根 · 炼器 · 授宝',()=>forgeView.actor(obj,Number(!!obj.job?.smithUid))).id='inspectForge';
      btn('赐福 · 天灵根',()=>{if(w.people.includes(obj)){w.bless(obj);tone(784);details()}}).id='gift'
    }
  }else if(!obj.name){
    btn('灵气图 · 降灵雨与散灵',()=>qiView.start(obj),'primary')
  }else if(obj.name){
    if(w.circles(obj).length){
      center(obj);
      if(width>620)cx+=125/scale;
      else cy+=height*.17/scale
    }
    if(w.kingdoms){
      kingdomView.entry();
      if(!obj.ruin&&!obj.folk)btn('地方建国 · 查看条件',()=>kingdomView.local(obj)).id='localNation'
    }
    if(!obj.ruin){
      const label=!w.kingdoms?'挑拨 · 选对手或切磋':!obj.folk?'挑起宗战':
        obj.kingdom===obj.id?'挑拨 · 选敌国或属府':'挑起叛乱 · 查看条件';
      btn(label,()=>clashView.begin(obj),'primary').id='sectProvoke'
    }
    btn('宗门职司与丹房',()=>hall(obj));
    if(!obj.ruin)btn('派系与心魔',plotBook);
    if(!obj.ruin)btn('山门建设与附庸',()=>estatePage(obj));
    if(!obj.ruin)btn('战俘、和约与内应',()=>courtBook('战局',obj));
    btn('盟约与征战',()=>relations(obj));
    btn('寻找最强门人',()=>{
    let p=w.people.filter(p=>p.team===obj.id).sort((a,b)=>b.rank-a.rank||b.xp-a.xp)[0];
    if(p){center(p);inspect(p)}else note('宗门已无人传承')
    })
  }
  if(window.mapHud?.compact)frameInspector(obj);
  details()
}
function details(){
  let p=focus,el=$('#values');if(!el)return;
  const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
  if(mode==='village'){
    el.innerHTML=locationCard(p)
  }else if(mode==='site'){
    $('h2').textContent=siteTitle(p);
    el.innerHTML=siteInfo(p);
    if(p.result){
      const open=$('#siteOpen');
      open.hidden=!p.result.uid;
      open.textContent=p.result.relic?'追查器号 '+p.result.relic+' 的去向':'查看得主'
    }
  }else if(mode==='person'){
    if(p.wildForm&&w.person(p.uid)===p){
      el.innerHTML=spiritView.readout(p);
      $('#follow').textContent=following?'停止追踪':'追踪生灵';
      return
    }
    if(w.person(p.uid)!==p){
      window.sagaView?.departed(p);
      const next=p.soul&&w.people.find(q=>q.soul===p.soul);
      el.innerHTML='<p>'+p.name+(p.ascended?'已飞升，名留山海志。':next?'今生为'+next.name:w.souls.some(s=>s.soul===p.soul)?'正在轮回。':'已经陨落。')+'</p>';
      if($('#inspectRoad'))$('#inspectRoad').hidden=true;
      const lost=window.rivalView?.fallOf(p),giftBtn=$('#inspectGift');
      if($('#inspectFate'))$('#inspectFate').disabled=w.person(p.uid)!==p;
      if(giftBtn){
        giftBtn.hidden=!lost;
        if(lost){giftBtn.textContent='陨落留痕 · 遗宝与传人';giftBtn.onclick=()=>rivalView.legacy(lost)}
      }
      $('#watchFrom').hidden=true;$('#follow').hidden=true;if($('#gift'))$('#gift').hidden=true;
      if($('#inspectTree'))$('#inspectTree').hidden=true;
      if(next&&following){inspect(next);following=true}
      else following=false;
      return
    }
    if(!p.beast&&!$('#bio')){const was=following;inspect(p);following=was;return}
    if($('#inspectRoad')){
      $('#inspectRoad').hidden=!!p.home;
      $('#inspectRoad').textContent='修真之路 · '+(p.job?.trial?'观劫与护道':p.rank===20?'仙帝讲道':'追至'+ranks[p.rank+1])
    }
    el.innerHTML=row(p.riftOrigin?'异界来客 · '+w.riftTypes().find(h=>h.key===p.riftOrigin).name:p.beast?'妖兽':(p.folk?p.folk+'族 · ':'')+affiliation(p)+' · '+p.age+'岁',p.action)+
    (p.beast?'':p.home?row(p.age<12?'孩童':p.duty?.market?'行商':p.duty?.to?'运贡人':occupations[p.duty?.work||p.trade]||'村民',temperaments[p.nature][0]+' · '+w.rootName(p)+'灵根')+
      '<small>'+(p.schooled?'村塾启蒙 · 资质 '+p.gift.toFixed(2):'入门或得赐福后开启修行。')+'</small>':row(p.rank===0?'凡人':ranks[p.rank]+'境',p.chaos?'混沌灵根':p.root+'系'+(p.blessed?'天灵根':p.gift>1.36?'上品灵根':'灵根'))+'<small>修为 '+Math.floor(Math.min(p.xp,w.need(p)))+' / '+w.need(p)+(p.rank===20?'　圆满开坛讲道':'　下一境 · '+ranks[p.rank+1])+'</small><progress value="'+p.xp+'" max="'+w.need(p)+'"></progress>')+
    (p.beast?'':'<small>'+affinities[p.root]+' · '+p.clan+'氏第'+p.generation+'代 · '+bloodlines[p.blood]+'</small>')+row('气血 '+Math.ceil(p.hp),'胜绩 '+p.wins)+
    (p.beast?'':'<small>'+(w.edition(p)?w.volumeTitle(p.volume):books[p.book]?.name||'尚无功法')+'　'+itemName(p)+'</small>');
    if(w.kingdoms&&w.nativeLife(p)){
      const tags=w.lifeTags(p),country=w.sect(w.countryOf(p));
      el.innerHTML+=row(country?.name||'无所属国家',p.possessed?'神魂 · '+w.allegiance(p)+'族':'战功 '+(p.warMerit||0));
      if(tags.length)el.innerHTML+='<small class="folkTitle">'+tags.join(' · ')+'</small>'
    }
    if(!p.beast)el.innerHTML+=intentText(p);
    if(p.riftOrigin)el.innerHTML+=row('境界',w.realm(p));
    if(p.demon)el.innerHTML+=row('本命神通',p.demon.skill)+
      '<small>降临前吸收 '+p.demon.qi+' 灵气，附近陨落 '+p.demon.deaths+' 名生灵，裂隙存在 '+(p.demon.age/16).toFixed(1)+' 年</small>';
    if(p.riftMerit||p.riftSlain)el.innerHTML+=row('镇魔功德 '+(p.riftMerit||0),'斩异族 '+(p.riftSlain||0));
    if(p.race)el.innerHTML+='<p class="intent">'+w.tribeOf(p).trait+'</p>';
    if(!p.home&&!p.beast)el.innerHTML+=qiView.readout(p);
    if(p.mind&&!p.beast)el.innerHTML+=row(w.mindStep(p).name+(p.mind.sealed?' · 轮回印':''),'元神 '+p.mind.points+' / '+w.mindStep(p).max);
    el.innerHTML+=courtInfo(p)+plotInfo(p);
    if(p.species||p.spiritLine)el.innerHTML+=spiritView.kinLine(p);
    if(w.canChannel(p))el.innerHTML+=row(w.castableArts(p).map(a=>(a.relic?'借·':'')+(w.branchName(a)||spells[a.kind].name)).join(' · '),'灵息 '+(p.spirit||0)+'/'+w.spiritLimit(p));
    if(!p.beast&&p.lastPower)el.innerHTML+='<small>神通 · '+w.powerRule(p.lastPower.rank).name+'　'+p.lastPower.year+' 年 · '+p.lastPower.detail+'</small>';
    if(p.job?.smithUid)el.innerHTML+=row(p.job.name+' · '+spells[p.job.rune].name,p.job.wait+' / '+kilnTicks+' 刻');
    if(p.rootAim)el.innerHTML+=row('静修 · '+spells[p.rootAim].name,Math.floor(p.insight||0)+' / '+w.insightNeeded(p));
    if(!p.beast){
      const mate=p.mate&&w.person(p.mate);
      if(mate||p.home&&p.study)el.innerHTML+=row(mate?'道侣 · '+mate.name:'乡学',p.home&&p.study?schoolTitles[p.study]:'');
    }
    $('#follow').textContent=following?'停止追踪':p.riftOrigin?'追踪异族':p.beast?'追踪妖兽':'追踪此人';if($('#gift'))$('#gift').hidden=p.blessed
  }else if(mode==='sect'){
    let list=w.people.filter(q=>q.team===p.id);
    const sovereign=p.id===p.kingdom;
    el.innerHTML=row(p.ruin?'遗址':p.folk?p.folk+'族 · '+(sovereign?'都城':'属府'):'在册门人',list.length+' 人')+row('占领灵脉',w.springs.filter(v=>v.owner===p.id).length+' 处')+row('历代飞升',p.glory+' 人')+'<small>'+ranks.map((n,i)=>{const count=list.filter(a=>a.rank===i).length;return count?n+' '+count:''}).filter(Boolean).join('　')+'</small>'
    el.innerHTML+=row(p.side+'道 · '+books[p.book].name,(p.folk?'城防 ':'山门 ')+Math.ceil(p.fort)+'/100')+'<progress value="'+p.fort+'" max="100"></progress><small>'+ties(p)+'</small>'
    if(w.kingdoms&&!p.ruin)el.innerHTML+=row(w.sect(p.kingdom)?.name||'地方自治',
      (p.folk?'国家战功 '+(p.battleWins||0):w.schoolFolk(p)+'族 · 战功 '+(p.warMerit||0)));
    const circles=w.circles(p);
    if(circles.length){
      const chip=(label,id,color)=>'<span style="color:'+color+'">'+label+' '+list.filter(q=>q.sideWith===id).length+'人</span>';
      const camps=[chip('金标 · 掌门一脉',p.chief,'#ffe17b')];
      for(const c of circles)camps.push(chip(factionLabels[c.slot||0]+' · '+c.name,c.leader,factionColors[c.slot||0]));
      el.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;font-size:13px;gap:5px;padding:6px 0">'+camps.join('')+'</div>'+el.innerHTML
    }
    if(!p.ruin)el.innerHTML+=row((p.folk?(sovereign?'国主 ':'府主 '):p.side==='魔'?'宗主 ':'掌门 ')+(w.person(p.chief)?.name||'待选'),'灵草 '+p.herbs+' · 丹药 '+p.pills)
  }else el.innerHTML=row('归属',w.sect(p.owner)?.name||'无主')+(w.tenant(p)?row('共用 · '+w.sect(p.lease.team).name,'至 '+p.lease.until+' 年'):'')+row('附近生灵',w.people.filter(q=>dist(q,p)<9).length)+qiView.readout(p)+row('可采灵草 '+p.herbs+'/12',p.dormant?'暂停生长':'每年生长 '+w.law('herb')+' 株')+'<p>'+(p.dormant?'脉源枯竭，修士会另寻出路。恢复至 180 即复苏，降灵雨可提前唤醒。':'多人吐纳会消耗脉源。无主或交战中的灵脉，连续占优 20 刻即可夺取。筑基散修可开宗。')+'</p>'+(p.progress?row(w.sect(p.claim)?.name,'争夺中 '+p.progress*5+'%'):'')
}
function journal(){
  show('journal','山海志');
  tabs('宗门');
  if(w.kingdoms)kingdomView.entry();
  btn('★ 风云录 · 收藏、传奇与战地遗迹',()=>sagaView.book(),'primary').id='sagaBook';
  spiritView.entries();
  if(window.mapHud?.compact){
    info('<small>灵历 '+w.year+' 年　人口 '+$('#peopleCount').textContent+'　宗门 '+$('#sectCount').textContent+'</small>');
    const latest=w.events[0];
    if(latest)btn('<b>近闻</b>'+latest.msg,()=>locate(latest),'row')
  }
  ascendView.entry();
  const directory=document.createElement('div');
  directory.className='directory';body.append(directory);
  for(const [id,art,name,detail,open] of [
    ['daoBook',3,'灵气图','功法谱 · 化神榜 · 魂修录',()=>daoBook()],
    ['villages',12,'人间村落',w.villages.length+' 村',villageBook],
    ['lives',13,'人间百态','追踪众生',livingBook],
    ['realms',14,'列国风云','国战与江湖',w.kingdoms?kingdomView.book:dynastyBook],
    ['routes',15,'水陆商路',(w.boats?.length||0)+' 艘商船',routesBook],
    ['court',4,'宗门风云','战俘与和约',()=>courtBook()],
    ['plots',17,'宗门暗流','化形与心魔',plotBook],
    ['lamps',16,'乡里灯火','查看掌灯人',lightMap.book]
  ]){
    const entry=document.createElement('button');
    entry.id=id;entry.onclick=open;
    entry.setAttribute('aria-label',name+' · '+detail);
    entry.innerHTML=emblem(art)+'<span>'+name+'<small>'+detail+'</small></span>';
    directory.append(entry)
  }
  info('<p>灵历 '+w.year+' 年　生灵 '+w.people.length+'　灵脉 '+w.springs.length+'　飞升 '+w.records['飞升']+'</p><h3>天下宗门</h3>');
  for(let s of w.sects)if(!s.vanished)btn('<span class="dot" style="color:'+s.color+'">◆</span>'+s.name+'<small>'+(s.ruin?'遗址':s.side+'道 · '+w.people.filter(p=>p.team===s.id).length+' 人 · 灵脉 '+w.springs.filter(v=>v.owner===s.id).length+' · 胜 '+s.victories)+'</small>',()=>{center(s);inspect(s)},'row');
  if(w.immortals.length)info('<h3>飞升录</h3><p>'+w.immortals.slice(0,12).map(p=>p.year+' 年　'+(w.sect(p.team)?.name||'散修')+' · '+p.name+(p.rank?' · '+ranks[p.rank]:'')).join('<br>')+'</p>');
  info('<h3>大事记</h3>');
  for(let ev of w.events)btn('<b>'+ev.year+'年</b>'+ev.msg,()=>locate(ev),'row')
}
function save(silent=false){
  if(restoringSlots||switchingSlots)return false;
  if(readError){if(!silent)note('原存档无法读取，已停止覆盖');return false}
  const n=slot,trial=thunderToy.active;
  function done(){
    save.warned=false;
    if(!silent)note(trial?'试局仅在本页暂存':'已保存到世界 '+n);
    return true
  }
  function failed(error){
    if(!silent||!save.warned){
      console.warn('世界存档写入失败',error);
      note('本地保存失败，请检查浏览器存储权限与空间')
    }
    save.warned=true;return false
  }
  try{
    const pending=thunderToy.storage.write([[slotKey(n),realmStorage.save(w)],[slotPrefix+'.active',String(n)]]);
    return pending?pending.then(done,failed):done()
  }catch(error){return failed(error)}
}
function menu(){
  show('menu','世界设置');
  if(thunderToy.menu())return;
  info('<div class="roadHero"><span><strong>世界 '+slot+' · '+w.year+' 年</strong><small>种子 '+w.seed+'<br>'+(readError?'原档读取失败，已停用自动保存':'每 15 秒自动保存')+'</small></span></div>');
  assist.menuEntry();
  if(!tribeEdition&&!pioneerEdition)kingdomView.menu();
  if(riftView.available())btn('空间裂隙 · 开启异界传送门',riftView.open).id='riftMenu';
  btn('切换世界 · 三个存档',slots,'primary');
  btn('凡人开荒 · 在空存档放下三十人',()=>sagaView.newPioneers()).id='newPioneers';
  btn(emblem(12)+'人间村落',villageBook,'menuLink');
  btn(emblem(11)+'天地法则',lawPage,'menuLink');
  btn(emblem(9)+'秘境与洞府',opportunities,'menuLink');
  btn(emblem(10)+'山海志 · 宗门与飞升榜',journal,'menuLink');
  btn('立即保存',()=>save());btn(sound?'音效 · 开':'音效 · 关',()=>{sound=!sound;tone();menu()});
  btn('开辟新世界',slots);
  const revision=document.querySelector('meta[name="revision"]')?.content;
  if(revision)info('<small>版本 '+revision+'</small>');
  if(window.mapHud?.compact)info('<p>横屏时点左下「造物」选工具，点 × 回到观察。右下「众生」里有天榜、投放、生死斗、天赐、灵气和挑拨。点右上眼睛清屏，再点恢复。人口、宗门和近闻收在山海志。</p>');
  info('<h3>怎么玩</h3><p>点「凡人开荒」放下三十人，'+(assist.canObserve?'镜头会自动追看大事。':assist.observeHint)+'想一路追着高手看，打开「天榜」点「随行天下第一」。强者会寻仇、夺宝、开宗或独闯山门，结下的血债还可能引来多宗围剿。</p><p>真身交手就在这张地图上。拖动或缩放可自由看，点「收起」后交战和已确认的连战仍会继续。点「止于本战」可取消后续场次。</p><p>点「天命」从众生册挑人，或直接在地图点人让他承命。选流派、赐下天命，等他渡劫称帝。点「破界」可以迎战界主，成帝后还能连续挑战界主。左上角点名字看列传，陨落后可选传人寻仇。</p><p>点「天赐」挑个小人，试试「偏心造神」。放手演化几年，去天榜找野生黑马。点「两人对撞」选一处战场，或试试「一人战众」。生死斗会真死人，战后从「陨落留痕」找仇家、神兵和传人。</p><p>点「挑拨」，'+(w.kingdoms?'选两国开战，点属府看起兵条件，切到「宗门」可让同国两宗交战。':'选两宗点将。切磋不伤真身，开战会影响世界。')+'点「战报」可赐福或停战。点右侧「观世」自动看热闹。点选当事人后用「追看后续」，镜头会接着追丢失的货、求和信或被掠的粮。点「下一处」跳过，拖动地图退出。拖动地图，滚轮或双指缩放。观察模式下点人查看灵根，点宗门旗号查看门人。从山海志打开「修真之路」，追踪一名修士从化神到仙帝。</p><p>布下灵脉，引来散修开宗。宗门争夺灵脉，修士会自发迎战妖兽。用天雷、造陆或化海改变他们的命运。</p>')
}
$('#close').onclick=$('#shade').onclick=()=>{
  const back=mode==='clashReport'&&$('#warReturn');
  if(back)back.click();else close()
};
$('#pause').onclick=()=>{if(mode==='roadRun'&&!ascendView.rate)close();paused=!paused;refresh()};
function cycleSpeed(){
  if(mode==='roadRun')close();
  speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];paused=false;refresh()
}
$('#speed').onclick=()=>assist.run('倍速',cycleSpeed);
followAccess.onChange(enabled=>{
  if(!enabled){
    dtSum=0;
    speed=1;following=false;
    window.sceneWatch?.stop(true);
    if(mode==='roadRun'){close();paused=true}
    const custom=customLifespan(w);
    if(custom)paused=true;
    note(custom?assist.lifeHint:assist.lockHint)
  }
  if(mode==='laws')updateLawSelection();
  refresh()
});
$('#menu').onclick=menu;$('#stats').onclick=$('#book').onclick=journal;$('#seal').onclick=heavens;
$('#plus').onclick=()=>zoom(1.34);$('#minus').onclick=()=>zoom(.75);$('#center').onclick=()=>{freeLens();home()};
setInterval(()=>save(true),15000);addEventListener('pagehide',()=>save(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
addEventListener('keydown',e=>{
  if(assist.blocked||window.rankView?.blocked)return;
  if(e.key==='Escape'){
    if(window.mandateView?.back())return;
    if(mapHud.dismiss())return;
    if(mapHud.clean){mapHud.reset();return}
    select(0)
  }
  if(window.mandateView?.blocked)return;
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('#pause').click()}
});

let plaques=[];
const sea=tileCanvas(192,192);
{
  const ctx=sea.getContext('2d'),r=randomStream(84),dot=pen(ctx);
  dot(0,0,192,192,'#195f81');
  for(let i=0;i<490;i++)dot(r()*192,r()*192,1+r()*6,1,r()<.65?'#91e8eb25':'#092e4c33')
}
const ocean=g.createPattern(sea,'repeat');
// Reuse one display sample per person. A new world has new person objects.
const strides=new WeakMap();
function rememberFooting(){
  for(const p of w.people)if(!p.beast&&!p.job?.aboard)rememberStep(p);
  for(const p of w.ecology.creatures)rememberStep(p)
}
function rememberStep(p){
    let s=strides.get(p);
    if(!s){s={moving:true};strides.set(p,s)}
    s.fromX=p.x;s.fromY=p.y;s.tick=w.time+1
}
function residentPose(p){
  const shown=crowd.pose(p);
  if(shown)return shown;
  const point=p.wildForm||fieldView.fighting(p)?p:courtMap.pose(p),s=strides.get(p);
  // Staged encounters, spawns and teleports take their new positions immediately.
  if(point!==p||!s||s.tick!==w.time||p.job?.aboard)return point;
  const dx=p.x-s.fromX,dy=p.y-s.fromY;
  if((!dx&&!dy)||dx*dx+dy*dy>12)return p;
  s.x=s.fromX+dx*dtSum;s.y=s.fromY+dy*dtSum;
  return s
}
// Count nearby actors in world space. A distant crowd or a camera pan should
// not change which effects a lone cultivator gets. Reuse the grid every frame.
const crowd=(()=>{
  const cell=6,stride=Math.ceil(W/cell)+4;
  const counts=new Uint16Array(stride*(Math.ceil(H/cell)+4)),trials=new Uint16Array(counts.length);
  const key=p=>(Math.floor(p.y/cell)+2)*stride+Math.floor(p.x/cell)+2;
  const poses=new WeakMap(),heads=new Array(counts.length),points=[];
  let frame=0;
  function begin(){
    frame++;points.length=0;
    counts.fill(0);trials.fill(0);
    for(const p of w.people)if(!p.job?.aboard){
      const k=key(p),trial=p.job?.trial&&p.job.pulse;
      for(let row=k-stride;row<=k+stride;row+=stride){
        for(let i=row-1;i<=row+1;i++){
          counts[i]++;
          if(trial)trials[i]++
        }
      }
    }
  }
  function busy(at){
    const k=key(at);
    return counts[k]>=5||trials[k]>=2
  }
  function pose(p){
    const s=poses.get(p);
    if(s?.frame===frame&&s.tick===w.time&&s.px===p.x&&s.py===p.y)return s
  }
  // Ease overlapping cultivators apart by at most two tiles on the map only.
  // Resolve from their interpolated positions, never from last frame's offsets.
  function space(actors,compact,dt){
    for(const p of actors){
      if(p.beast||p.home||p.job?.duelField||p.job?.quest||!compact(p))continue;
      const a=residentPose(p);
      if(a!==p&&a!==strides.get(p))continue;
      let s=poses.get(p);
      if(!s){s={};poses.set(p,s)}
      s.blend=s.frame===frame-1&&dt>0?1-Math.exp(-dt*16):1;
      s.frame=frame;s.tick=w.time;s.px=p.x;s.py=p.y;s.moving=a.moving;
      s.x=s.ax=a.x;s.y=s.ay=a.y;s.uid=p.uid;
      points.push(s)
    }
    if(!points.length)return;
    for(let pass=0;pass<3;pass++){
      heads.fill(null);
      for(const a of points){
        const k=key(a);
        for(let row=k-stride;row<=k+stride;row+=stride)for(let i=row-1;i<=row+1;i++){
          let limit=12;
          for(let b=heads[i];b&&limit--;b=b.next){
            let dx=a.x-b.x,dy=(a.y-b.y)*.8;
            if(Math.abs(dx)>3||Math.abs(dy)>3)continue;
            if(!dx&&!dy){dx=Math.sin(a.uid);dy=Math.cos(a.uid)}
            const d=Math.sqrt(dx*dx+dy*dy);
            if(d>=3)continue;
            const push=(3-d)*.48/d;
            dx*=push;dy*=push/.8;
            a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
          }
        }
        a.next=heads[k];heads[k]=a
      }
      for(const a of points){
        const dx=a.x-a.ax,dy=a.y-a.ay,len=Math.hypot(dx,dy);
        if(len>2){a.x=a.ax+dx*2/len;a.y=a.ay+dy*2/len}
      }
    }
    for(const a of points){
      a.dx=(a.dx||0)*(1-a.blend)+(a.x-a.ax)*a.blend;
      a.dy=(a.dy||0)*(1-a.blend)+(a.y-a.ay)*a.blend;
      a.x=a.ax+a.dx;a.y=a.ay+a.dy;a.next=null
    }
  }
  const packed=p=>counts[key(p)]>=10;
  return {begin,busy,packed,space,pose}
})();
function use(x,y,drag=false){
  let a=toWorld(x,y);
  if(!panel.hidden){close();return}
  if(window.riftView?.place(a))return;
  if(window.tribeView?.tap(a,x,y))return;
  if(window.rivalView?.tap(a,x,y))return;
  if(qiView.active){qiView.touch(a);return}
  if(window.clashView?.tap(x,y))return;
  if(tool===5&&spiritView.pending)return spiritView.place(a);
  if(tool===0){
    if(window.riftView?.hit(x,y))return;
    const spirit=spiritView.pick(x,y);
    if(spirit){center(spirit);scale=Math.max(scale,7.5);inspect(spirit);following=assist.canObserve;details();return}
    const ship=shippingMap.pick(x,y);
    if(ship){followShip(ship);return}
    const actor=mapLife.pick(x,y);
    if(actor){center(actor);scale=Math.max(scale,9);inspect(actor);following=assist.canObserve;details();return}
    const lamp=lightMap.pick(x,y);
    if(lamp){lightMap.view(lamp.id);return}
    const box=w.chests?.find(c=>Math.hypot(x-X(c.x),y-Y(c.y)+scale*2)<Math.max(12,scale*2.8));
    if(box){inspectChest(box);return}
    let label=plaques.find(q=>Math.abs(q.x-x)<q.w/2&&Math.abs(q.y-y)<14);
    if(label){inspect(label.s);return}
    const gate=w.sites.find(q=>Math.hypot(X(q.x)-x,Y(q.y)-y-scale*2.5)<Math.max(10,scale*3.2));
    if(gate){inspect(gate);return}
  }
  const radius=tool===2?29:18;
  let p=null,best=1;
  for(const q of w.people){
    if(tool===2&&q.beast)continue;
    const point=residentPose(q),unit=scale*figureSize(q)/U;
    const dx=x-X(point.x),dy=y-Y(point.y)+unit*((point===crowd.pose(q)?6:7)+flightHeight(q,clock));
    const d=q.beast?Math.hypot(dx,dy)/radius:
      Math.hypot(dx/Math.max(radius,4.5*unit),dy/Math.max(radius,8*unit));
    if(d<best){p=q;best=d}
  }
  if(tool===0){
    let site=[...w.sects,...w.springs,...w.villages].find(q=>!q.vanished&&Math.hypot(X(q.x)-x,Y(q.y)-y-scale*2)<Math.max(14,scale*(q.name?5:3)));
    const scar=!p&&!site&&w.scars.find(h=>dist(a,h)<=h.r+1&&h.cells.some(([k])=>k===index(a.x,a.y)));
    if(p||site)inspect(p||site);
    else if(scar)sagaView.scarPage(scar);
    else if(window.kingdomView?.tapLand(a))return;
    else note('点选小人、秘境、灵脉、战地遗迹或宗门旗号');
    return
  }
  if(tool===2){
    if(!p)return note('请点选一名凡人或修士');
    w.bless(p);tone(740);select(0);inspect(p);return
  }
  if(a.x<=0||a.y<=0||a.x>=W||a.y>=H)return note('请在世界范围内操作');
  if(tool===9){
    if(!w.dry(a.x,a.y))return note('请选择陆地');
    if(w.sites.filter(q=>q.placed).length>=3)return note('同时最多开启三处秘境');
    const gate=w.addSite(a,null,true);
    if(!gate)return note('请远离村落、宗门、灵脉和洞府');
    w.assignJobs();tone(825);select(0);inspect(gate);refresh();return
  }
  if(tool>=7){
    if(!w.paint(a.x,a.y,tool===7))return note('请避开村落、宗门和灵脉');
    if(!drag)tone(318);return
  }
  if(tool===6){
    w.thunder(a);tone(122);refresh();return
  }
  if(!w.dry(a.x,a.y))return note('请选择陆地');
  if(tool===3||tool===4){
    if(w.tribes?.flags.some(f=>dist(a,f)<(tool===4?10:5)))return note('请避开族旗');
    if(w.villages.some(v=>dist(a,v)<(tool===4?29:16)))return note('与已有村落太近');
    if(w.springs.concat(w.sects,w.sites).some(q=>dist(a,q)<(tool===4?19:10)))return note('与已有灵脉、宗门或机缘太近');
    if(tool===3){
      if(w.springs.length>=48)return note('灵脉已达 48 处');
      w.spring(a);w.log('天道开辟了一处新灵脉',a);tone(657);return
    }
    if(w.sects.length>=18)return note('宗门已达 18 座')
  }
  let count=tool===1?5:tool===4?8:1;
  if(w.people.length+count>400)return note('本界最多容纳 400 名生灵');
  if(tool===1){
    const {village}=w.releaseMortals(a);
    note((village?village.name+'安家':'五名凡人降临')+' · 点观世追看');
    w.effect(a,'降生');refresh();tone(515);return
  }
  let s=tool===4?w.found(a):null;
  for(let i=0;i<count;i++){
    let p=w.spawn(i?w.near(a.x+w.r()*14-7,a.y+w.r()*12-6,10)||a:a,s?.id||0,tool===5);
    if(s)p.rank=i===0?2:1
  }
  if(!s)w.log('妖兽现世，修士前往迎战',a);
  w.effect(a,s?'开宗':tool===5?'妖兽':'降生');refresh();tone(tool===5?185:515)
}
const fingers=new Map();
// A tool tap can reveal a button under the finger on pointerup. Suppress the
// synthetic touch click, since the canvas already handled it via Pointer Events.
canvas.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
let moved=false,origin,lastPaint;
function inMapArea(e){
  if(window.mandateView?.blocked||window.rankView?.blocked)return false;
  const r=mapLife.hudRect();
  return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
}
canvas.onpointerdown=e=>{
  if(e.button!==0||!inMapArea(e))return;
  if(mapHud.dismiss())return;
  if(mode==='roadRun')close();
  window.sceneWatch?.stop();
  canvas.setPointerCapture(e.pointerId);
  let a={x:e.clientX,y:e.clientY};fingers.set(e.pointerId,a);origin=a;moved=fingers.size>1;lastPaint=null;following=false
};
canvas.onpointermove=e=>{
  let old=fingers.get(e.pointerId);if(!old)return;
  let a={x:e.clientX,y:e.clientY};fingers.set(e.pointerId,a);
  if(dist(a,origin)>5)moved=true;
  if(!moved)return;
  freeLens();
  if(fingers.size>=2){
    let other=[...fingers.values()].find(q=>q!==a);
    if(other)zoom(dist(a,other)/Math.max(1,dist(old,other)),(a.x+other.x)/2,(a.y+other.y)/2)
  }else if(qiView.painting&&panel.hidden){
    if(!inMapArea(e))return;
    const from=lastPaint||origin,span=dist(from,a);
    if(lastPaint&&span<scale*6)return;
    const count=Math.min(48,Math.max(1,Math.ceil(span/(scale*8))));
    for(let i=lastPaint?1:0;i<=count;i++){
      qiView.touch(toWorld(from.x+(a.x-from.x)*i/count,from.y+(a.y-from.y)*i/count),true)
    }
    lastPaint=a
  }else if((tool===7||tool===8)&&panel.hidden){
    if(inMapArea(e)&&(!lastPaint||dist(a,lastPaint)>scale*3)){use(a.x,a.y,true);lastPaint=a}
  }else{cx-=(a.x-old.x)/scale;cy-=(a.y-old.y)/scale}
};
canvas.onpointerup=e=>{
  if(!fingers.delete(e.pointerId))return;
  if(!moved&&!fingers.size&&inMapArea(e)){
    if(window.mandateView?.active)window.mandateView.leave();
    use(e.clientX,e.clientY)
  }
};
canvas.onpointercancel=e=>{moved=true;fingers.delete(e.pointerId)};
canvas.onwheel=e=>{if(inMapArea(e)){e.preventDefault();zoom(Math.exp(-e.deltaY*.0013),e.clientX,e.clientY)}};
let illustrated=false;
// Stalls, rice paddies and training grounds are baked into the terrain.
for(const id of ['villageArt','stageArt']){
  const img=document.getElementById(id);
  if(!img.complete)img.addEventListener('load',()=>{bgRev=-1},{once:true})
}
function draw(dt){
  window.mandateView?.draw(dt);
  if(!window.rankView?.blocked){
    if(!assist.blocked)window.sceneWatch?.update(dt);
    window.clashView?.update();window.rivalView?.update(dt)
  }
  if(bgRev!==w.revision||illustrated!==terrainArt.ready()){
    illustrated=terrainArt.ready();bg=landscape(w,bg);bgRev=w.revision
  }
  if(assist.canObserve&&following&&focus){
    const point=focus.uid?residentPose(focus):focus;
    if(window.mapHud?.compact)frameInspector(point);
    else{
      cx=point.x+(width>620?125/scale:0);cy=point.y+(width>620?0:height*(mode==='roadRun'?.07:.15)/scale)
    }
  }
  cx=clamp(cx,0,W);cy=clamp(cy,0,H);
  let t=clock;
  g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=false;
  g.save();g.translate(X(0),Y(0));g.scale(scale/U,scale/U);
  g.fillStyle=terrainArt.expanse(g,w.plane)||ocean;
  g.fillRect(-X(0)*U/scale-2,-Y(0)*U/scale-2,width*U/scale+4,height*U/scale+4);
  g.imageSmoothingEnabled=scale*dpr<2*U;
  g.drawImage(bg,0,0,W*U,H*U);
  g.imageSmoothingEnabled=false;
  g.save();g.setTransform(dpr,0,0,dpr,0,0);terrainArt.sky(g,t);g.restore();
  const showQi=qiView.active||window.rivalView?.pickingField;
  if(showQi)qiView.draw(g);
  if(w.ageId===2||w.ageId===3){
    g.fillStyle=w.ageId===2?'#a6773721':'#50194e41';g.fillRect(0,0,W*U,H*U)
  }
  const b=pen(g);
  crowd.begin();
  for(let j=0;j<230;j++){
    let x=(j*137+43)%W,y=(j*73+Math.floor(j/10))%H;
    if(w.land[index(x,y)]>2)continue;
    let a=Math.sin(t*1.9+j*13);if(a>.2)b(x*U+Math.round(a*4),y*U,3*a+1,1,w.plane==='魔'?'#ffb743b0':'#cefffa9c')
  }
  shippingMap.roads(b,t);
  window.sagaView?.ground(b,t);
  rites.halls(b,t);
  mapLife.ground(b,t);
  window.clashView?.ground(t);
  fieldView.ground();
  if(w.kingdoms?.borders&&!showQi&&!window.mapHud?.clean&&!window.rivalView?.spectating)window.kingdomView?.draw();
  if(!showQi)window.riftView?.draw(t);
  if(w.tribes&&!showQi)window.tribeView?.ground(t);
  const inView=(a,r)=>Math.abs(a.x-cx)<=width/(2*scale)+r&&Math.abs(a.y-cy)<=height/(2*scale)+r;
  for(let v of w.springs)if(!v.dormant&&inView(v,12))crystal(g,v,w.sect(v.owner)?.color||'#47edd5',t);
  const contest=mode==='site'&&focus?.relic&&!focus.result&&w.sites.includes(focus)?focus:null;
  for(const a of w.sites)if(a!==contest&&inView(a,14))portal(g,a,t);
  for(const s of w.sects)if(s.stage>=3&&!s.ruin&&!(s.breachUntil>w.time)&&inView(s,17))shieldRing(g,s,t);
  lightMap.draw(b,t);
  hillMap.draw(b,t);
  courtMap.smoke(b,t);
  if(contest){
    const x=Math.round(contest.x*U),y=Math.round(contest.y*U);
    oval(g,x,y,25,9,'#1b3149a3');
    for(let i=0;i<20;i++){
      const ang=i*Math.PI/10+t*.22;
      b(x+24*Math.cos(ang),y+9*Math.sin(ang),2,1,i%5?'#ebb470':'#fff6ac')
    }
    portal(g,contest,t)
  }
  // Use the same presented positions as the hit test, including staged handovers.
  const clearAreas=mapLife.hudBounds().slice();
  function coversFace(x,y,half,h){
    return faces.some(a=>Math.abs(x-a.x)<half+a.half&&Math.abs(y-a.y)<h+a.half)
  }
  function protect(point,half,head){
    const x=X(point.x),y=Y(point.y);
    if(x>-half&&x<width+half&&y>-8&&y<height+head)clearAreas.push({x,half,top:y-head,base:y+8})
  }
  function placeLabel(x,y,l,h){
    if(window.mapHud?.clean)return null;
    if(x<-l/2||x>width+l/2||y<0||y>height+h)return null;
    if(window.sceneWatch?.subject&&(x-l/2<3||x+l/2>width-3))return null;
    const anchor=y;
    for(let i=0;i<4;i++){
      if(window.sceneWatch?.tracing&&wayfinder.covers(x,y,l,h))return null;
      let top=y;
      for(const a of clearAreas){
        if(Math.abs(x-a.x)<l/2+a.half&&y+h/2+6>a.top&&y-h/2<a.base)top=Math.min(top,a.top-h/2-7)
      }
      if(top===y){
        if(y<55+h/2&&(x+l/2>width-182||x-l/2<105))return null;
        return y
      }
      if(top<h/2||anchor-top>Math.max(70,scale*13))return null;
      y=top
    }
    return null
  }
  if(scale>=3.5)for(const a of Object.values(w.lanterns))protect(a,scale*3,scale*8.5);
  if(!showQi)for(const a of w.riftGates||[])protect(a,Math.max(19,scale*3.5),Math.max(44,scale*8));
  if(scale>=3)for(const a of w.sites)if(a.relic)protect(a,scale*3.5,scale*10);
  if(scale>=3)for(const v of w.villages)if(v.alarm){
    const a=w.alarmBeast(v)?.prowl;
    if(a){protect(a.store,scale*4,scale*9);protect(a.cover,scale*4,scale*7)}
  }
  const caravans=[],patients=[],envoys=[],onStage=[],guests=[],ceremony=[],conclave=[],delegates=[],contenders=[];
  const walkers=[],rituals=[],faces=[];
  const featured=window.sceneWatch?.subject||fieldView.subject()||((following||mode==='person')&&focus?.uid?focus:null);
  const onRoad=mode==='roadRun'&&featured,moment=ascendView.moment;
  function compact(p){
    if(p===featured||p===focus||p.uid===moment?.source||p.uid===moment?.opponent)return false;
    if(p.rank>=3||p.job?.ward||fieldView.fighting(p))return crowd.busy(p);
    return !p.home&&!p.beast&&crowd.packed(p)
  }
  const sizes=new Uint16Array(w.sects.length+1);
  fieldView.begin(featured);
  // Keep spell trails and the entire ritual behind the silhouettes. Dedicated
  // close-ups still paint their subject on top of the darkened scene below.
  function castSpells(){
    for(const fx of w.fx)if(fx.type==='术'&&!fieldView.suppress(fx)&&(!onRoad||fx.source===featured.uid)&&inView(fx,150/scale)){
      spellView.cast(b,fx,fx.source!==featured?.uid&&crowd.busy(fx))
    }
  }
  if(!moment&&!onRoad)castSpells();
  for(const p of w.people){
    if(p.team)sizes[p.team]++;
    if(w.kingdoms&&!p.beast&&!p.ascended&&p.hp>0){
      const id=w.countryOf(p);
      if(id&&p.team!==id)sizes[id]++
    }
    if(p.job?.aboard)continue;
    if(!inView(p,Math.max(7,60/scale)))continue;
    if(p.job?.trial||p.job?.ward)rituals.push(p);
    if(contest&&p.job?.site===contest.id){contenders.push(p);continue}
    if(p.job?.torch||p.duty?.torch||p.duty?.thank||p.job?.repay||p.job?.petition||hillMap.active(p)){envoys.push(p);continue}
    if(p.duty?.convoy||p.duty?.guardFor||p.job?.rob||p.job?.recoverGoods){caravans.push(p);continue}
    if(p.duty?.clinic){patients.push(p);continue}
    if(courtMap.mark(p)){delegates.push(p);continue}
    if(secretMap.active(p)){conclave.push(p);continue}
    if(p.job?.hallVisit){ceremony.push(p);continue}
    if(onRoad&&p.job?.ward===featured.uid)continue;
    if(p.job?.fair&&!p.job.pickFair&&dist(p,w.sect(p.job.fair))<12){guests.push(p);continue}
    if(p.job?.recruit||p.duty?.teacher||p.duty?.peer||p.duty?.challenger){onStage.push(p);continue}
    if(p!==featured)walkers.push(p)
  }
  crowd.space(walkers,compact,dt);
  for(const p of rituals){
    if(onRoad&&(p===featured||p.job.ward===featured.uid))continue;
    const at=residentPose(p),ward=p.job.ward&&w.person(p.job.ward);
    rites.signs(p,at.x*U,at.y*U,b,t,compact(p)||ward&&compact(ward))
  }
  walkers.sort((a,b)=>(crowd.pose(a)||a).y-(crowd.pose(b)||b).y||a.uid-b.uid);
  for(const p of walkers)drawResident(p);
  shippingMap.fairs(b,t,guests);
  for(const guest of guests)if(guest!==featured)drawResident(guest);
  mapLife.stages(b,t,onStage);
  for(const p of onStage)if(p!==featured)drawResident(p);
  for(const p of ceremony)if(p!==featured)drawResident(p);
  secretMap.council(b,conclave,t);
  for(const p of conclave)if(p!==featured&&!p.job?.appointment)drawResident(p);
  for(const p of delegates)if(p!==featured&&!courtMap.gathering(p))drawResident(p);
  courtMap.heralds(b,delegates,t);
  for(const p of delegates)if(p!==featured&&p.job.jailed)drawResident(p);
  for(const p of delegates)if(p!==featured&&!p.job.jailed&&courtMap.gathering(p))drawResident(p);
  for(const p of conclave)if(p!==featured&&p.job?.appointment)drawResident(p);
  for(const p of patients)if(p!==featured)drawResident(p);
  for(const p of caravans)if(p!==featured)drawResident(p);
  for(const p of envoys)if(p!==featured)drawResident(p);
  for(const p of contenders)if(p!==featured)drawResident(p);
  for(const p of w.ecology.creatures)if(p!==featured&&inView(p,14))drawResident(p);
  if(onRoad){
    g.fillStyle=featured.job?.trial?'#101e38a8':'#0c203760';
    g.fillRect(-X(0)*U/scale-2,-Y(0)*U/scale-2,width*U/scale+4,height*U/scale+4);
    for(const p of rituals)if(p.job.ward===featured.uid)drawResident(p)
  }
  if(featured&&!featured.job?.aboard&&w.person(featured.uid)===featured)drawResident(featured);
  function drawResident(p){
    if(p.wildForm){
      const point=residentPose(p),lit=featured===p||focus===p;
      if(lit||p.shaping)protect(point,scale*4,scale*(p.shaping?12:6)+20);
      spiritArt.draw(p,point,t,lit);return
    }
    const point=residentPose(p);
    if(p.demon)protect(point,70,scale*27/U+29);
    if(p===featured||scale>=3.5&&(p.job?.torch||p.duty?.torch||p.duty?.thank||p.prowl||p.duty?.repel||p.job?.rain||p.duty?.convoy||p.duty?.guardFor||p.job?.rob||p.job?.recoverGoods||p.duty?.clinic||courtMap.mark(p)||secretMap.active(p))){
      protect(point,Math.max(24,scale*3.8),scale*Math.max(7,mapLife.headroom(p))+36)
    }
    const x=point.x*U,y=point.y*U,small=compact(p);
    if(scale>=3.5&&!p.home&&!p.beast){
      const head=(small?8:10)+flightHeight(p,t);
      faces.push({x:X(point.x),y:Y(point.y)-scale*head/U,half:scale*1.35})
    }
    if(w.destined(p))window.mandateFx?.halo(g,x,y,p,t);
    const quiet=contest&&p.job?.site!==contest.id&&dist(p,contest)<13;
    const dim=quiet||fieldView.quiet(p)||featured&&!fieldView.fighting(p)&&p!==featured&&p.job?.ward!==featured.uid&&(window.sceneWatch?.subject&&wayfinder.overview||scale>=4&&dist(p,featured)<11)&&!courtMap.inScene(featured,p);
    if(dim){g.save();g.globalAlpha*=quiet?.17:.4}
    if(focus===p||featured===p){
      oval(g,x,y,8,3,'#ffdd75');oval(g,x,y,6,2,'#24584c')
    }else if(p.job?.duelField){
      const leader=p.uid===w.rival?.pair[0].uid,small=!leader&&w.rival?.pack;
      oval(g,x,y,small?4:6,2,leader?'#7ff2d9':'#ff9862');
      oval(g,x,y,small?3:5,1,leader?'#155352':'#722e22')
    }
    if(onRoad&&(p===featured&&p.job?.trial||p.job?.ward===featured.uid))rites.signs(p,x,y,b,t);
    const actor=p.feralUntil>w.time||p.job?.feral?{...p,beast:true,name:'赤焰虎',left:point.facing??p.left}:
      point.facing==null?p:{...p,left:point.facing};
    const stroke=mapLife.swings(p.action)?Math.sin(t*8+p.uid):0;
    const lord=p.gateOrigin!=null&&window.mandateFx?.sprite(g,8+p.gateOrigin,x,y,20,p.left);
    if(p.home){
      const size=figureSize(p);
      g.save();g.translate(x,y);g.scale(size,size);
      figure(g,p,0,0,p.duty?.market?'#279c9e':p.duty?.to?'#e37f4a':'#c4b781',t,point.moving,stroke);g.restore()
    }else if(p.demon)riftView.lordFigure(actor,x,y,t,point.moving,stroke);
    else if(!lord)figure(g,actor,x,y,(p.race&&w.tribeOf(p).color)||w.sect(p.team)?.color||'#fdf0ce',t,point.moving,stroke,small);
    if(p.race)window.tribeView?.insignia(p,x,y,t);
    if(p.species)spiritArt.mark(p,x,y,t);
    if(p.home&&w.injured(p)){
      b(x-4,y-11,9,2,'#ffefd1');b(x+1,y-11,2,2,'#cd5544')
    }
    if(p.pet){
      const dx=x+(actor.left?10:-10),dy=y-3+Math.round(Math.sin(t*4+p.uid));
      if(!mapArt.draw(g,'灵宠'+p.pet.name,dx,dy+2,10,actor.left)){
        const fur=p.pet.kind==='守'?'#91e4ef':'#ffb354';
        b(dx-4,dy-3,8,5,'#393041');b(dx-3,dy-4,6,5,fur);
        b(dx-3,dy-6,2,2,fur);b(dx+1,dy-6,2,2,fur);
        b(dx-2,dy-3,1,1,'#142931');b(dx+1,dy-3,1,1,'#142931')
      }
    }
    if(p.duty?.army||p.job?.exile||p.job?.contest){
      if(small)b(x-5,y-10,2,2,p.duty?.army?'#ed5742':'#bf70ff');
      else{
        b(x-6,y-20,1,16,'#45222a');b(x-12,y-20,6,7,p.duty?.army?'#ed5742':'#bf70ff');b(x-11,y-18,3,2,'#fff7cd')
      }
    }
    if(p.job?.load){b(x-6,y-10,4,6,'#805835');b(x-6,y-12,4,3,'#b8ef61')}
    if(!small&&scale>3&&!p.job?.quest&&!p.job?.trial&&!p.job?.ward&&!p.job?.torch&&!secretMap.active(p)&&!courtMap.mark(p)&&(p.job?.social||p.action==='村塾研读'||p.action==='编修农书')){
      const j=p.job;
      const color=j?.hunt?'#ff9268':j?.peer?'#ffb6d1':j?.pupils||j?.mentor||!j?'#ffe589':'#83e5ff';
      b(x+5,y-19,1,10,'#563728');b(x+6,y-19,5,4,color);b(x+11,y-18,1,2,color)
    }
    if(scale>4&&w.sects[p.team-1]?.chief===p.uid){
      const top=y-flightHeight(p,t)-(small?12:17);
      if(small){b(x-1,top,3,1,'#ffda70');b(x,top-1,1,1,'#fff4a1')}
      else{
        b(x-2,top,5,1,'#b96a25');b(x-2,top-1,5,1,'#ffda70');
        b(x-2,top-2,1,1,'#ffda70');b(x,top-3,1,3,'#fff4a1');b(x+2,top-2,1,1,'#ffda70')
      }
    }
    if(followAccess.enabled&&p.soul&&p.soul===w.pinned){
      b(x-3,y-23,7,2,'#633c31');b(x-2,y-23,5,2,'#ffea6f');b(x-1,y-21,3,2,'#ffea6f')
    }
    if(!small&&p.item?.level===3&&scale>4)b(x+5,y-10+Math.sin(t*3)*2,2,3,'#fff396')
    if(p.decree||p.featherUntil>w.time||p.vortex||p.rock||p.frostUntil||p.ember||p.vines||p.stone||p.wardUntil||p.exposedUntil)spellView.status(p,x,y,b,t,small);
    mapLife.actor(actor,b,x,y,t,small);
    if(p.job&&!p.job.trial&&!p.job.ward&&!p.job.duelField&&!p.job.quest)rites.signs(p,x,y,b,t,small);
    if(hillMap.active(p))hillMap.actor(p,b,x,y,t);
    if(p.duty?.torch||p.job?.torch)lightMap.actor(p,b,x,y,t);
    secretMap.actor(p,x,y,b,t);
    if((p.duty?.thank||courtMap.mark(p))&&!(p.job?.front&&window.clashView?.inParty(p)))courtMap.actor(p,x,y,b,t);
    if(p.duty?.convoy||p.duty?.guardFor||p.job?.rob||p.job?.recoverGoods)shippingMap.caravan(p,b,x,y,t);
    else if(p.duty?.route||p.job?.pickFair)shippingMap.labor(p,b,x,y,t);
    if(dim)g.restore()
  }
  shippingMap.ships(b,t);
  if(moment){
    g.fillStyle='#0a1a305c';g.fillRect(-X(0)*U/scale-2,-Y(0)*U/scale-2,width*U/scale+4,height*U/scale+4);
    const p=w.person(moment.source),q=w.person(moment.opponent);
    if(q&&q!==p)drawResident(q);
    if(p)drawResident(p);
    spellView.highlight(b,moment)
  }
  else if(onRoad)castSpells();
  g.restore();
  plaques=[];
  g.textAlign='center';g.textBaseline='middle';
  let font=clamp(Math.round(scale*3.7),12,16);g.font='bold '+font+'px "Microsoft YaHei", sans-serif';
  if(!window.rivalView?.spectating&&!moment&&!onRoad&&!showQi)for(let s of w.sects){
    if(s.vanished)continue;
    if(window.clashView?.picking&&!clashView.selectable(s))continue;
    let x=X(s.x),y=Y(s.y)-Math.round(11*scale)-15,n=sizes[s.id];
    if(y<0||y>height+font+11)continue;
    const label=s.kingdom===s.id&&width<height?s.name.slice(0,-1):s.name;
    let name=label+'  '+(s.ruin?'遗址':s.kingdom===s.id?n+'人':s.fort<100?'守'+Math.ceil(s.fort):n),l=Math.round(g.measureText(name).width)+29,h=font+11;
    if(s.folk&&width<height&&x>=0&&x<=width)x=clamp(x,l/2+6,width-l/2-60);
    y=placeLabel(x,y,l,h);if(y===null)continue;
    if(scale>=4&&rituals.some(p=>p.job.trial&&p.job.pulse&&Math.abs(X(p.x)-x)<l/2+scale*9&&y<Y(p.y)+h&&y>Y(p.y)-scale*20-h))continue;
    if(plaques.some(q=>Math.abs(q.x-x)<(q.w+l)/2&&Math.abs(q.y-y)<h))continue;
    plaques.push({x,y,w:l,s});
    g.fillStyle='#132f36ec';g.strokeStyle=s.ruin?'#c9b88e':s.color;g.lineWidth=1.6;
    drawLabelBox(g,x-l/2,y-h/2,l,h,6);
    g.fillStyle=g.strokeStyle;g.beginPath();g.moveTo(x-5,y+h/2);g.lineTo(x,y+h/2+5);g.lineTo(x+5,y+h/2);g.fill();
    const war=!s.ruin&&w.sects.some(q=>w.relation(q.id,s.id)==='交战');
    if(war)g.fillStyle='#ff9775';
    g.fillText(war?'战':s.folk?.[0]||'◆',x-l/2+11,y+1);g.fillStyle=war?'#ffb196':'#fff6d8';g.fillText(name,x+6,y+1)
  }
  if(!window.rivalView?.spectating&&!moment&&!onRoad&&!showQi)villageLabels(placeLabel);
  if(!window.rivalView?.spectating&&!moment&&!onRoad&&!showQi)window.riftView?.lordLabels();
  if(w.tribes&&!moment&&!showQi&&!onRoad&&!window.rivalView?.spectating)window.tribeView?.banners(t);
  for(const fx of w.fx){
    if(fx.type==='族击'){window.tribeView?.strike(fx);fx.t+=dt;continue}
    if(fx.type==='命技'){
      window.mandateFx?.onMap(fx);
      if(!paused&&$('#shade').hidden)fx.t+=dt;continue
    }
    if(fx.type==='术'){
      if(!paused&&$('#shade').hidden)fx.t+=dt;
      continue
    }
    if(fx.type==='神通'){if(!paused&&$('#shade').hidden&&!window.mandateView?.blocked)fx.t+=dt;continue}
    const at=fx;
    fx.t+=dt;let a=fx.t,x=X(at.x),y=Y(at.y),r=(fx.type==='天雷'?10:5)*scale;
    if(fieldView.suppress(fx)||moment||onRoad&&(featured.uid!==fx.actor||featured.job?.trial||fx.type.endsWith('劫'))||
      window.tribeView?.active&&window.tribeView.quiet(fx))continue;
    const minor=crowd.busy(fx)&&!(fx.actor&&(fx.actor===featured?.uid||fx.actor===focus?.uid))&&
      fx.type!=='天雷'&&fx.type!=='飞升'&&fx.type!=='仙帝';
    if(minor&&fx.type.endsWith('劫'))continue;
    if(fx.type==='飞升'||fx.type==='仙帝')rites.beam(x,y,a);
    if(minor)r*=.45;
    g.globalAlpha=mapLife.intensity(fx)*Math.max(0,1-a);g.strokeStyle=fx.color;g.lineWidth=2;
    if(fx.type==='天雷'&&a<.38){
      g.beginPath();g.moveTo(x,y);
      for(let j=1;j<11;j++)g.lineTo(x+(Math.random()-.5)*34,y-j*24);
      g.strokeStyle='#a39fff';g.lineWidth=9;g.stroke();g.strokeStyle='#fff';g.lineWidth=4;g.stroke()
    }
    g.beginPath();g.ellipse(x,y,r*a,r*a*.68,0,0,Math.PI*2);g.stroke();
    if(fx.type!=='击'&&!mapLife.effects[fx.type]){
      g.lineWidth=3;g.strokeStyle='#224337';const ty=y-(onRoad?scale*8:Math.max(22,scale*6))-36*a;
      if(!minor||!coversFace(x,ty,font*fx.type.length/2,10)){
        g.strokeText(fx.type,x,ty);g.fillStyle=fx.color;g.fillText(fx.type,x,ty)
      }
    }
    g.globalAlpha=1
  }
  w.fx=w.fx.filter(f=>f.t<(f.type==='击'||f.type==='族击'?.32:f.type==='神通'?1.55:1));
  window.sceneWatch?.halo(t);
  if(!showQi)window.sagaView?.marks(t);
  if(showQi)qiView.labels(g);
  else if(!window.rivalView?.spectating&&!window.mandateView?.active)mapLife.events(t,coversFace);
  window.clashView?.marks(t);window.rivalView?.marks();fieldView.foreground()
}
let prev=performance.now(),uiAt=0;
// At 10x a stalled WebView used to immediately run up to twelve ticks,
// feeding the cost back into the next frame. Limit wall-clock catch-up
// while keeping fractional progress and every simulated step intact.
const maxCatchUpSteps=3;
let coveredWidth=0,coveredHeight=0;
let pendingTime=0,pendingWorld,pendingRate;
function frame(now){
  const dt=clamp((now-prev)/1000,0,.14);prev=now;
  if(window.rankView?.blocked){
    pendingTime=0;pendingWorld=null;
    // Freeze the covered map, including auto-follow, without changing the pause setting.
    if(coveredWidth!==canvas.width||coveredHeight!==canvas.height){
      draw(0);coveredWidth=canvas.width;coveredHeight=canvas.height
    }
    requestAnimationFrame(frame);return
  }
  coveredWidth=coveredHeight=0;
  if(!paused&&$('#shade').hidden&&!assist.blocked&&!window.mandateView?.blocked&&!window.clashView?.picking&&!window.rivalView?.picking){
    clock+=dt;
    const rate=ascendView.rate;
    const baseSpeed=assist.rate(rate||speed)*8;
    const closeBattle=window.rivalView?.closeFight;
    const simSpeed=closeBattle&&speed===1?Math.min(baseSpeed,2.6):baseSpeed;
    const ticksPerSecond=window.mandateView?.rate||thunderToy.rate()||simSpeed;
    if(rate){
      pendingTime=0;pendingWorld=null;dtSum=Math.min(dtSum+dt*ticksPerSecond,6)
    }else{
      // Absorb a short missed refresh on a subsequent frame with spare
      // capacity. Never replay a long stall, another slot or a prior speed.
      const steps=dt*ticksPerSecond;
      const due=steps+(pendingWorld===w&&pendingRate===ticksPerSecond?pendingTime:0);
      const run=Math.min(due,maxCatchUpSteps);
      pendingTime=steps>maxCatchUpSteps*2?0:Math.min(due-run,1);
      pendingWorld=pendingTime?w:null;pendingRate=ticksPerSecond;
      dtSum+=run
    }
    while(dtSum>=1){
      if(dtSum<2&&!rate)rememberFooting();
      w.tick();
      if(window.mandateView?.step()){dtSum=0;break}
      if(window.rivalView?.step()){dtSum=0;break}
      if(rate&&ascendView.step())break;
      if(mode==='ship'&&focus?.handler)trackDock();
      if(window.sceneWatch?.needsStep)window.sceneWatch.update(0);
      dtSum--
    }
  }else{pendingTime=0;pendingWorld=null}
  if(now>uiAt){refresh();uiAt=now+300}
  draw(dt);requestAnimationFrame(frame)
}
select(0);refresh();
// In the unbundled entry a frame can fire before the later HUD scripts load.
async function startFrames(){
  if(restoringSlots){
    try{
      await worldSlots.restore();
      if(worldSlots.usingDB){
        const active=Number(worldSlots.getItem(slotPrefix+'.active'));
        const restored=World.load(worldSlots.getItem(slotKey(active)));
        slot=active;w=restored;readError=false;firstPioneers=false;bgRev=-1;
        paused=!!(w.rival?.breach||w.mandate?.expedition||!followAccess.enabled&&customLifespan(w));
        select(0);home();refresh()
      }
    }catch(error){
      console.warn('备用存档读取失败',error);
      if(worldSlots.usingDB)readError=true
    }finally{restoringSlots=false;document.body.inert=false}
  }
  if(readError)note('原存档读取失败，已停止覆盖');
  else if(!followAccess.enabled&&customLifespan(w)){paused=true;refresh();note(assist.restoreHint)}
  prev=performance.now();requestAnimationFrame(frame)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startFrames,{once:true});
else startFrames();


;
'use strict';
// One native modal page owns focus, backdrop and input capture. Its tabs stay mounted.
window.rankView=(()=>{
  const {boards,valid,localTable}=PlayerRanking,{ranks}=platform;
  const explain=e=>PlayerRanking.explain(e,ranks?.name);
  const service=PlayerRanking.create(ranks,()=>({world:w,slot,readError,trial:thunderToy.active}));
  const page=document.createElement('dialog');
  page.className='bar';page.id='playerBoard';page.setAttribute('aria-labelledby','rankTitle');
  page.innerHTML=`
    <div class="rankHeading">
      <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke-linejoin="round"><use href="#rankCup"/></svg>
      <h2 id="rankTitle">玩家排行榜</h2>
      <button id="rankRefresh" title="刷新榜单">刷新</button>
      <button id="rankClose" autofocus aria-label="关闭排行榜">×</button>
    </div>
    <div class="rankModes" role="group" aria-label="排行项目"></div>
    <div class="rankPeriods" role="group" aria-label="排行范围">
      <button data-period="all">总榜</button><button data-period="week">本周</button>
      <button data-period="day">今日</button><button data-period="local">本机</button>
    </div>
    <div class="rankTable">
      <div class="rankColumns"><span>名次</span><span id="rankWho"></span><span id="rankUnit"></span></div>
      <div id="rankPanes"></div>
    </div>
    <div class="rankFooter">
      <div id="rankMine"></div>
      <div class="rankAction">
        <div><small id="rankOrigin"></small><b id="rankValue"></b></div>
        <button id="rankSubmit">提交成绩</button>
      </div>
      <small id="rankRule"></small>
      <small id="rankStatus" role="status"></small>
    </div>`;
  document.body.append(page);
  const refreshBtn=$('#rankRefresh'),send=$('#rankSubmit'),panes=new Map();
  const offline=()=>!ranks?.available();
  for(const tab of page.querySelectorAll('[data-period]:not([data-period="local"])')){
    if(!ranks?.periods.includes(tab.dataset.period))tab.remove()
  }
  if(!ranks){
    $('#rankTitle').textContent='本机排行榜';
    $('#playerRank').title='本机排行榜';
    $('#playerRank').setAttribute('aria-label','本机排行榜');
  }
  const display=n=>n.toLocaleString('zh-CN');
  let key,period,version=0,session=0,active,current,locals,skipped;
  for(const [name,board] of Object.entries(boards)){
    const button=document.createElement('button');
    button.dataset.board=name;
    button.innerHTML=emblem({power:14,wins:6,ascent:2}[name])+board.title;
    page.querySelector('.rankModes').append(button)
  }
  function paneFor(id){
    if(panes.has(id))return panes.get(id);
    const scroll=document.createElement('div');
    scroll.className='rankScroll';scroll.tabIndex=0;scroll.setAttribute('role','list');
    const empty=document.createElement('div');empty.className='rankEmpty';
    scroll.append(empty);$('#rankPanes').append(scroll);
    const pane={scroll,empty,rows:new Map()};
    panes.set(id,pane);
    return pane
  }
  function renderRows({rows,mine},message){
    const {scroll,empty,rows:nodes}=active;
    const y=scroll.scrollTop;
    const anchor=y>0&&[...scroll.children].find(node=>node!==empty&&node.offsetTop+node.offsetHeight>y);
    const offset=anchor?anchor.offsetTop-y:0;
    const keep=new Set();
    $('#rankPanes').classList.toggle('rankShort',rows.length<=3);
    empty.hidden=rows.length>0;
    empty.textContent=message;
    rows.forEach((row,i)=>{
      let id=String(row.id);
      if(keep.has(id))id+='@'+row.rank;
      keep.add(id);
      let node=nodes.get(id);
      if(!node){
        node=document.createElement('div');node.className='rankRow';node.setAttribute('role','listitem');
        node.innerHTML='<b></b><div><span></span><small></small></div><b></b>';
        nodes.set(id,node)
      }
      const mineRow=period==='local'?row.slot===current?.slot:mine?.ranked&&row.rank===mine.rank&&row.score===mine.score;
      node.classList.toggle('rankSelf',!!mineRow);
      if(node.dataset.place!==String(row.rank))node.dataset.place=row.rank;
      const detail=node.querySelector('small');
      const fields=[[node.firstChild,row.rank],[node.querySelector('span'),row.nickname],
        [detail,row.detail||''],[node.lastChild,display(row.score)]];
      for(const [el,value] of fields)if(el.textContent!==String(value))el.textContent=value;
      detail.hidden=!row.detail;
      if(scroll.children[i]!==node)scroll.insertBefore(node,scroll.children[i])
    });
    for(const [id,node] of nodes)if(!keep.has(id)){node.remove();nodes.delete(id)}
    if(y>0)scroll.scrollTop=anchor?.isConnected?anchor.offsetTop-offset:y
  }
  function localResults(){
    if(!locals){
      locals=current?[current]:[];skipped=false;
      // Trial storage is intentionally quarantined from the real slots.
      if(!thunderToy.active)for(const n of [1,2,3]){
        if(n===slot)continue;
        try{
          const raw=thunderToy.storage.getItem(slotKey(n));
          if(raw)locals.push(PlayerRanking.snapshot(World.load(raw),n))
        }catch{skipped=true}
      }
    }
    const rows=localTable(locals,key);
    const mine=rows.find(row=>row.slot===current?.slot);
    renderRows({rows},thunderToy.active?'试局不参与本机排行':'暂无成绩，'+boards[key].goal);
    setReadout('#rankMine',mine?'当前世界 · 第 '+mine.rank+' 名':'当前世界未上榜');
    setReadout('#rankStatus',skipped?'已跳过无法读取的存档':!ranks?'仅比较本机三个世界的存档':
      offline()?'在'+ranks.host+'打开可提交成绩':'仅比较本机存档，切到玩家榜可提交')
  }
  function action(busy=false){
    const score=current?.[key].score;
    const done=service.submitted(key,score);
    const writing=service.writing;
    send.hidden=period==='local'||!current||offline();
    send.disabled=!!writing||busy||!valid(score)||done;
    send.textContent=writing?.key===key?'提交中…':done?'今日已提交':'提交成绩';
    refreshBtn.disabled=!!writing||busy;
    refreshBtn.textContent=busy?'读取中':'刷新'
  }
  async function load(force=false,notice=''){
    const token=++version,board=boards[key],local=period==='local';
    for(const button of page.querySelectorAll('[data-board],[data-period]')){
      button.setAttribute('aria-pressed',button.dataset.board===key||button.dataset.period===period)
    }
    const next=paneFor(key+'/'+period);
    if(active&&active!==next)active.scroll.hidden=true;
    active=next;active.scroll.hidden=false;
    setReadout('#rankWho',local?'存档':ranks.name+'玩家');
    setReadout('#rankUnit',board.unit);
    setReadout('#rankRule',board.rule);
    const record=current?.[key];
    setReadout('#rankOrigin',record?'世界 '+slot+' · '+(record.score?record.detail:'灵历 '+current.year+' 年'):'当前世界');
    setReadout('#rankValue',record?board.unit+'  '+display(record.score):thunderToy.active?'仙帝下山 · 仅可看榜':'读档失败 · 仅可看榜');
    if(local){
      if(force)locals=null;
      action();localResults();return
    }
    const placeholder=offline()?'请在'+ranks.host+'查看玩家排行':'正在读取榜单…';
    if(!active.rows.size)renderRows({rows:[]},placeholder);
    else $('#rankPanes').classList.toggle('rankShort',active.rows.size<=3);
    setReadout('#rankMine',offline()?'离线浏览':'正在查询我的名次…');
    setReadout('#rankStatus',notice||(offline()?'切换到「本机」可比较存档':''));
    if(offline()){action();return}
    action(true);
    try{
      const data=await service.read(key,period,force);
      if(token!==version)return;
      const {mine,error,rows}=data;
      renderRows(data,'本期还没有人上榜');
      const personal=error?explain(error):mine.ranked?'我的名次 · 第 '+display(mine.rank)+' 名　'+display(mine.score):'本期尚未上榜';
      setReadout('#rankMine',personal);
      const higher=mine?.ranked&&rows.find(row=>row.rank===mine.rank-1);
      const gap=higher&&higher.score>=mine.score&&valid(higher.score+1)?'超过上一名需要 '+display(higher.score+1):'';
      setReadout('#rankStatus',notice||(!current?'请在正式世界提交':!record.score?board.goal:
        !valid(record.score)?'成绩超出平台范围':gap||'每榜保留最高分，同分先到者优先'))
    }catch(e){
      if(token!==version)return;
      if(!active.rows.size)renderRows({rows:[]},explain(e));
      setReadout('#rankMine',active.rows.size?'上次榜单 · '+explain(e):'暂未获取名次');
      setReadout('#rankStatus',notice||'可稍后刷新，或切换到「本机」')
    }finally{if(token===version)action()}
  }
  async function submit(){
    if(send.disabled||send.hidden)return;
    const request=service.submit(key);
    setReadout('#rankStatus','等待'+ranks.name+'确认…');
    action();
    await finishSubmission(request,key)
  }
  async function finishSubmission(request,board){
    const serial=session;
    let notice;
    try{
      const best=await request;
      notice='已提交 · 最佳成绩 '+display(best)
    }
    catch(e){notice=e?.type==='expired'?'请核对当前账号的名次':explain(e)}
    if(!page.open||document.hidden||serial!==session)return;
    if(key===board&&period!=='local')load(false,notice);
    else action()
  }
  function open(initial='power'){
    if(page.open)return;
    session++;key=initial;period=offline()?'local':'all';
    current=service.current();locals=null;
    fingers.clear();moved=true;
    page.showModal();
    load();
    if(service.writing)finishSubmission(service.writing.pending,service.writing.key)
  }
  function closeBoard(){
    if(!page.open)return;
    version++;page.close();current=locals=null
  }
  $('#playerRank').onclick=()=>open();
  $('#rankClose').onclick=closeBoard;
  refreshBtn.onclick=()=>load(true);
  send.onclick=submit;
  page.oncancel=e=>{e.preventDefault();closeBoard()};
  page.onkeydown=e=>e.stopPropagation();
  page.onclick=e=>{
    const tab=e.target.closest('[data-board],[data-period]');
    if(tab){
      if(tab.dataset.board===key||tab.dataset.period===period)return;
      key=tab.dataset.board||key;period=tab.dataset.period||period;
      load()
    }else if(e.target===page){
      const r=page.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBoard()
    }
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      service.invalidate();version++;
      for(const node of page.querySelectorAll('.rankSelf'))node.classList.remove('rankSelf')
    }else if(page.open)load()
  });
  return {open,get blocked(){return page.open}}
})();

;
'use strict';
// A read-only field guide. Only an explicit map tap while placing a spirit changes the world.
window.spiritView=(()=>{
  let pending='',species='',actor=null,kind='',version='';
  const shades={金:'#ffdf94',木:'#bce693',水:'#8bdcf8',火:'#ffa17f',土:'#e4bd91'};
  function add(host,tag,cls,text){
    const e=document.createElement(tag);if(cls)e.className=cls;
    if(text!=null)e.textContent=text;host.append(e);return e
  }
  function button(host,cls,text,click,id){
    const e=add(host,'button',cls,text);e.onclick=click;if(id)e.id=id;return e
  }
  function edit(node,str){if(node.textContent!==str)node.textContent=str}
  function entries(){
    const box=add(body,'div','guideDoors');
    const a=button(box,'','万灵谱',()=>book(),'openSpirits');
    a.prepend(spiritArt.icon('fox'));
    const b=button(box,'','术法树',()=>tree(),'openTree');
    b.prepend(spiritArt.icon('blade'))
  }
  function pick(x,y){
    let best=Infinity,result;
    for(const p of w.ecology.creatures){
      const a=residentPose(p),r=Math.max(10,scale*2.8);
      const d=Math.hypot(x-X(a.x),y-Y(a.y)+scale*(p.species==='blade'?3.2:p.species==='carp'?1:2.1));
      if(d<=r&&d<best){best=d;result=p}
    }
    return result
  }
  function clearTool(){
    if(!pending)return;
    pending='';const key=nav.querySelectorAll('button')[5];
    key.innerHTML=emblem(5)+labels[5];key.title=tips[5]
  }
  function plant(code){
    if(w.ecology.creatures.length>=w.spiritLimitWild())return note('野外生灵已满，待一位化形或离场');
    select(5);pending=code;
    const k=spiritKinds[code],key=nav.querySelectorAll('button')[5];
    const instruction='点'+k.place+'放下'+k.name;
    $('#hint').textContent=instruction;key.title=instruction;key.innerHTML=emblem(5)+'生灵';
    $('#craftToggle').innerHTML=emblem(5)+'生灵';$('#craftToggle').title=instruction
  }
  function place(a){
    const code=pending,k=spiritKinds[code];
    if(w.ecology.creatures.length>=w.spiritLimitWild()){select(0);return note('野外生灵已满')}
    const p=w.seedSpirit(code,a,code==='blade'?0:6);
    if(!p)return note(code==='blade'?'请点尚未生出剑灵的遗址':'请在'+k.place+'落下，远离同族');
    select(0);center(p);inspect(p);following=assist.canObserve;refresh();tone(710)
  }
  function progress(p){
    if(p.shaping)return p.action==='等候入世'?'人间已满 · 等候入世':
      '化形劫 '+p.shaping+' / 32 刻 · 把握 '+Math.round(w.wildChance(p)*100)+'%';
    return w.realm(p)+' · 修为 '+Math.floor(p.xp)+' / '+w.wildNeed(p)+' · '+p.deedsDone+' 次善缘'
  }
  const kinLine=p=>'<small class="kinDesc">'+(p.species?p.origin+'化形 · 第 '+p.shaped+' 年入世':
    w.spiritKind(p).name+'灵裔 · 祖上 '+p.spiritAncestor)+'</small>';
  function readout(p){
    const k=spiritKinds[p.species],limit=p.shaping?32:w.wildNeed(p);
    return '<div class="row"><b>'+p.action+'</b><span>'+p.root+'灵 · '+p.age+'岁</span></div>'+
      '<small>'+progress(p)+'</small><progress max="'+limit+'" value="'+(p.shaping||p.xp)+'"></progress>'+
      '<small>'+k.deed+'。</small><small>气血 '+Math.ceil(p.hp)+'　灵气 '+w.qiAt(p)+(p.cargo?'　携'+p.cargo:'')+'</small>'+
      (p.lastDeed?'<p class="kinDesc">'+p.lastDeed+'</p>':'')
  }
  function showPerson(p){
    if(!w.livingRef(p))return note('已离开人世，可在风云录查找旧事');
    select(0);center(p);inspect(p);following=assist.canObserve;details()
  }
  function watch(p){
    if(!w.livingRef(p))return note('此生已结束');
    sceneWatch.start(p,true,true)
  }
  function personRow(p,sub,action){
    const row=add(body,'div','guidePerson');
    const link=button(row,'','',action||(()=>showPerson(p)));
    link.dataset.who=p.uid;
    add(link,'b','',p.name+' · '+w.realm(p)+' ›');
    add(link,'small','',sub).dataset.live=p.uid;
    const follow=button(row,'guideFollow','随行',()=>watch(p));
    follow.setAttribute('aria-label','随行观世 · '+p.name)
  }
  function legendRow(e){
    if(e)button(body,'guideMemory',e.year+' 年 · '+e.msg+' ›',()=>sagaView.eventPage(e))
  }
  function tabs(items,selected,click,icon){
    const wrap=add(body,'div','guideTabs'+(icon?' kinTabs':''));
    for(const [key,label] of items){
      const tab=button(wrap,'',label,()=>click(key));
      tab.dataset.key=key;tab.setAttribute('aria-pressed',String(key===selected));
      if(icon)tab.prepend(spiritArt.icon(key));
      else{
        tab.style.setProperty('--accent',shades[key]);
        if(w.livingRef(actor)?.arts?.some(a=>a.kind===key))tab.dataset.studied='true'
      }
    }
  }
  function book(code){
    const list=w.ecology.creatures;
    species=code||list.find(p=>p.shaping)?.species||list[0]?.species||'fox';
    actor=null;show('spiritBook','万灵谱');drawBook()
  }
  function bookStamp(){
    const ids=w.ecology.creatures.map(p=>p.uid+'-'+p.rank+'-'+!!p.shaping);
    return [w.year,w.people.length,w.records.灵裔降生,...ids].join(',')
  }
  function drawBook(){
    version=bookStamp();
    const k=spiritKinds[species],eco=w.ecology;
    const wild=eco.creatures.filter(p=>p.species===species);
    const shaped=w.people.filter(p=>p.species===species);
    const kin=w.people.filter(p=>p.spiritLine===species);
    const guide=add(body,'p','guideLead','万物会自行开灵、结缘、渡劫。点「随行」可一直看到化形之后。');
    guide.id='spiritLead';
    tabs(Object.entries(spiritKinds).map(([key,h])=>[key,h.name]),species,book,true);
    const card=add(body,'div','kinCard');
    card.style.setProperty('--accent',k.color);card.append(spiritArt.icon(species));
    const summary=add(card,'div');
    add(summary,'b','',k.root+'灵 · '+k.place);add(summary,'small','',k.deed+'。');
    add(body,'p','kinCount','野外 '+wild.length+'　化形在世 '+shaped.length+'　灵裔 '+kin.length);
    if(!wild.length&&!shaped.length&&!kin.length){
      const history=eco.first[species];
      add(body,'small','guideEmpty',history?'此刻山海间未见其踪迹。':
        (species==='blade'?'战场留下遗迹后，有机会孕出剑灵。':'放下凡人后，灵气会在'+k.place+'孕育'+k.name+'。'))
    }
    for(const p of wild)personRow(p,p.action+' · '+progress(p));
    for(const p of shaped.slice(-5).reverse())personRow(p,(w.sect(p.team)?.name||'散修')+' · '+p.shaped+' 年化形 · '+p.action);
    if(kin.length){
      add(body,'h3','','灵裔 · '+k.name);
      for(const p of kin.slice(-4).reverse())personRow(p,'祖上 '+p.spiritAncestor+' · '+p.action)
    }
    const manual=button(body,'guideSpawn','在'+k.place+'放下'+k.name,()=>plant(species),'spawnSpirit');
    if(eco.creatures.length>=w.spiritLimitWild()){
      manual.disabled=true;manual.textContent='野外已满 · 待生灵入世'
    }
    const first=eco.first[species],form=eco.forms[k.name];
    if(first||form){
      add(body,'h3','','本族初见');
      for(const label of ['开灵','化形'])legendRow(w.saga.history.find(e=>e.species===species&&e.kind===label))
    }
    button(body,'','五行术法树 · '+w.artName(k.root),()=>tree(null,k.root));
    button(body,'','返回风云录',()=>sagaView.book('近闻'))
  }
  function tree(p=null,element){
    actor=p?sagaRef(p):null;
    const main=p?.arts?.find(a=>a.perfected)||p?.arts?.find(a=>a.branch)||p?.arts?.[0];
    kind=element||main?.kind||p?.root||w.saga.history.find(e=>e.art)?.art||'金';
    show('artTree','术法树'+(p?' · '+p.name:''));drawTree()
  }
  function treeStamp(){
    const p=w.livingRef(actor),a=p?.arts?.find(a=>a.kind===kind);
    return [w.year,w.people.length,p?.soul,a?.kind,a?.branch,a?.hint,a?.stage,a?.perfected,w.records.术法分支,w.records.绝式大成].join(',')
  }
  function artLine(p,a){
    if(!a)return p&&w.borrowedArt(p)?.kind===kind?'借自法宝 · 借术不积累心得':p?'尚未悟得此术，以下为招式预览':'每门术法有两条修行路，每人择其一。';
    if(a.perfected)return '绝式已成 · '+a.finalYear+' 年悟得'+w.branchName(a)+' · 施法 '+a.casts+' 次';
    return '心得 '+(a.study||0)+'/'+w.branchNeed(a)+'　'+(a.branch?(p.rank<3?'金丹后可成绝式':'修炼绝式'):'尚未分支')+' · 施法'+a.casts+'次'
  }
  function drawTree(){
    version=treeStamp();
    const p=w.livingRef(actor),a=p?.arts?.find(a=>a.kind===kind),routes=w.artPaths(kind);
    const pair=Object.keys(spells).map(k=>[k,k]);
    tabs(pair,kind,k=>tree(p,k));
    const chart=add(body,'div','artChart');chart.style.setProperty('--accent',shades[kind]);
    const root=add(chart,'div','artBase');
    add(root,'strong','',w.artName(kind));add(root,'small','',spells[kind].text);
    const arms=add(chart,'div','artArms');
    for(const r of routes){
      const own=a?.branch===r.id,lean=!a?.branch&&a?.hint===r.id;
      const column=add(arms,'div','artArm'+(own?' known':lean?' leaning':a?.branch?' other':''));
      column.dataset.path=r.id;
      for(const final of [false,true]){
        const active=own&&(!final||a.perfected),move=final?r.final:r.name;
        const first=w.saga.moves?.[move];
        const node=add(column,'div','artNode'+(active?' lit':''));
        add(node,'b','',move);
        add(node,'small','',final?r.finish:r.text);
        add(node,'span','',active?'已悟 · '+(final?a.finalYear:a.branchYear)+' 年':
          lean&&!final?'已得心诀':!a&&first?first.year+' 年 · '+first.name+' 首悟':final?'绝式':'分支')
      }
    }
    if(actor&&!p)add(body,'p','guideLead',actor.name+'已离开人世，以下为在世同修。');
    const sub=add(body,'div','artProgress');
    add(sub,'b','',artLine(p,a)).id='artStatus';
    if(a){
      if(!a.perfected){const bar=add(sub,'progress');bar.max=w.branchNeed(a);bar.value=a.study||0;bar.id='artBar'}
      const route=w.branchChoice(p,a);
      add(sub,'small','',a.branch?a.why+' · '+a.source:a.hintFrom?'受'+a.hintFrom+'指引，倾向'+route.route.name:
        '目前倾向'+route.route.name+'。'+route.why+'，实战和师承还能改变方向。')
    }
    if(p){
      const links=add(body,'div','guideDoors');
      button(links,'','查看'+p.name,()=>showPerson(p),'treeInspect');
      button(links,'','随行观世',()=>watch(p),'treeFollow')
    }
    add(body,'small','guideHelp','静修积 1 点，实战施法积 12 点。'+branchGoal+' 点悟分支，金丹后累积 '+finalGoal+' 点可练成绝式。师授与读卷能传心诀，修为要自己练。');
    const guide=a?.guide&&w.livingRef({uid:a.guide,soul:a.guideSoul});
    if(guide){add(body,'h3','','传诀者');personRow(guide,a.hintFrom,()=>guide.beast?showPerson(guide):tree(guide,kind))}
    else if(a?.guideName)add(body,'small','guideEmpty','传诀者 '+a.guideName+' 已离世');
    const users=[];
    for(const h of w.people){
      if(h===p||h.beast||h.hp<=0||h.ascended)continue;
      const other=h.arts?.find(b=>b.kind===kind);
      if(other)users.push({h,a:other})
    }
    users.sort((l,r)=>(r.a.study||0)-(l.a.study||0));
    const heirs=p?users.filter(({a})=>a.guide===p.uid&&a.guideSoul===p.soul):[];
    if(heirs.length){
      add(body,'h3','','得其心诀 · '+heirs.length+' 人');
      for(const {h,a} of heirs.slice(0,4))personRow(h,w.branchName(a)||'研习心诀',()=>tree(h,kind))
    }
    for(const r of routes){
      const group=users.filter(u=>u.a.branch===r.id);
      if(group.length){
        add(body,'h3','',r.name+' · '+(p?'其他同修 ':'在世 ')+group.length+' 人');
        for(const {h,a} of group.slice(0,2))personRow(h,w.branchName(a)+' · '+a.why,()=>tree(h,kind))
      }
      const first=w.saga.moves?.[r.name];
      if(first)legendRow(w.taleById(first.event))
    }
    const learners=users.filter(u=>!u.a.branch);
    if(learners.length){
      add(body,'h3','','尚在参悟 · '+learners.length+' 人');
      for(const {h,a} of learners.slice(0,3))personRow(h,'心得 '+(a.study||0)+' / '+branchGoal,()=>tree(h,kind))
    }
    if(actor)button(body,'','查看天下传承',()=>tree(null,kind));
    button(body,'','返回风云录',()=>sagaView.book('近闻'))
  }
  function refresh(){
    if(mode!=='artTree'&&mode!=='spiritBook')return;
    const isTree=mode==='artTree';
    if(version!==(isTree?treeStamp():bookStamp())){
      const y=body.scrollTop;body.replaceChildren();
      if(isTree)drawTree();else drawBook();
      body.scrollTop=y;return
    }
    if(isTree){
      const p=w.livingRef(actor),a=p?.arts?.find(a=>a.kind===kind);
      edit($('#artStatus'),artLine(p,a));
      if($('#artBar'))$('#artBar').value=a?.study||0
    }else for(const el of body.querySelectorAll('[data-live]')){
      const p=w.person(+el.dataset.live);
      if(p?.wildForm)edit(el,p.action+' · '+progress(p))
    }
  }
  return {book,tree,entries,clearTool,pick,place,progress,kinLine,readout,refresh,get pending(){return pending}}
})();

;
'use strict';
// One HUD lane, one readable headline and one bounded batch for the next turn.
// Reading the feed never advances the world or removes entries from the chronicle.
function createBulletin(openTale,priority){
  const feed=$('#feed'),lead=$('#sagaLead'),kind=$('#sagaKind'),text=$('#sagaText');
  const viewport=$('#sagaWindow'),track=$('#sagaTrack'),count=$('#sagaCount');
  const victory=$('#kingdomVictory'),stars=$('#openSaga span');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const favorite=new Set(['破境','渡劫','遇险','雪恨','陨落','离世','化形','灵散','夺宝','绝式']);
  const epoch=new Set(['一统','统一天下','种族绝迹','种族重现','复国','杀穿三界','仙帝护族','天命陨落']);
  const major=new Set(['神选之子','亡国','兼并','灭宗','破山','天下围剿','国战','界战','破界','帝脉返祖','神通','夺旗','天榜登顶']);
  const limit=24,lifetime=18000,rest=2800;
  let seen,pending,batch,until,next,expires,scroll,hold=0;
  const blank=()=>!w.people.length&&!w.ecology.creatures.length&&!w.sects.length&&!w.villages.length;
  const royal=e=>w.kingdoms&&(e.id===w.kingdoms.split||e.kind==='一统'&&w.kingdoms.winner);
  const label=e=>e.kind==='破境'&&e.actors[0]?.rank===20?'称帝':e.victim?.rank===20?'帝陨':e.kind;
  function score(e){
    const rank=e.kind==='破境'?e.actors[0]?.rank:e.victim?.rank;
    if(royal(e))return 100;
    if(rank===20||epoch.has(e.kind))return 80;
    if(e.level!==2&&(rank??0)<10&&!(e.star&&favorite.has(e.kind))&&e.kind!=='界战')return 0;
    return (major.has(e.kind)||rank>=10?35:10)+priority(e)
  }
  function collect(now){
    const {news,history,seq}=w.saga;
    if(seq===seen)return;
    const add=e=>{
      const weight=score(e);
      if(weight)pending.push({e,weight,at:now})
    };
    for(const e of news){
      if(e.id<=seen)break;
      add(e)
    }
    // A large battle can roll the short log over between HUD refreshes.
    const oldest=news[news.length-1]?.id??seq+1;
    if(oldest>seen+1)for(const e of history){
      if(e.id<=seen)break;
      if(e.id<oldest)add(e)
    }
    seen=seq;
    pending.sort((a,b)=>b.weight-a.weight||b.e.id-a.e.id);
    // One extra entry distinguishes a full batch from a truncated one.
    if(pending.length>limit+1)pending.length=limit+1
  }
  function nation(e){
    const {winner,pick,defeatedPick}=w.kingdoms,bet=w.sect(pick);
    const result=bet?(!defeatedPick&&pick===winner?' · 你押中了！':' · 你押的'+(defeatedPick||bet.oldName||bet.name)+'落败'):'';
    victory.querySelector('b').textContent=e.nations||w.sect(winner).name;
    victory.querySelector('strong').firstChild.nodeValue=e.nations?(e.kind==='分裂'?'属府自立':e.kind):'大一统';
    victory.querySelector('.wager').textContent=e.nations||!bet?'':!defeatedPick&&pick===winner?'押中了':'未押中';
    victory.querySelector('small').textContent='灵历 '+e.year+' 年'+
      (e.nations?' · '+(e.local?'开创新朝':'脱离'+e.former+'自立'):result)
  }
  // Hold both ends. Only the overflowing part travels, once, in wall time.
  function fit(){
    scroll?.cancel();scroll=null;
    viewport.classList.remove('long');
    if(!batch.length||!viewport.clientWidth)return;
    const overflow=!reduce.matches&&track.scrollWidth>viewport.clientWidth;
    viewport.classList.toggle('long',overflow);
    const dx=overflow?track.scrollWidth-viewport.clientWidth:0;
    const duration=Math.max(5000,Math.min(10500,2600+dx*20));
    until=performance.now()+duration;
    if(!reduce.matches&&track.animate){
      scroll=track.animate([
        {transform:'translateX(20px)',opacity:0},
        {transform:'none',opacity:1,offset:240/duration},
        {transform:'none',opacity:1,offset:1300/duration},
        {transform:'translateX(-'+dx+'px)',opacity:1,offset:1-1300/duration},
        {transform:'translateX(-'+dx+'px)',opacity:1}
      ],{duration,fill:'both'})
    }
  }
  function clear(){
    scroll?.cancel();scroll=null;batch=[];hold=0;
    viewport.classList.remove('long');
    lead.hidden=true;victory.hidden=true;
    feed.classList.remove('newsVisible','imperial','epic','legendary')
  }
  function reset(){
    seen=w.saga.seq;pending=[];next=0;clear()
  }
  function present(now){
    const overflow=pending.length>limit;
    batch=pending.slice(0,limit).map(row=>row.e);pending=[];
    const e=batch[0],special=!!royal(e),more=batch.length-1;
    victory.hidden=!special;kind.hidden=text.hidden=special;
    if(special){$('#tip').hidden=true;nation(e)}
    kind.textContent=special?'':label(e);
    text.textContent=special?'':e.msg;
    count.hidden=!more;count.textContent=overflow?more+'+':more?'+'+more:'';
    lead.title=e.year+'年 · '+e.msg+(more?' · 另有 '+more+' 条'+(overflow?'以上':''):'');
    lead.setAttribute('aria-label','查看播报 · '+lead.title);
    feed.classList.toggle('imperial',special);
    feed.classList.toggle('legendary',score(e)>=80);
    feed.classList.toggle('epic',e.level===2||special);
    feed.classList.add('newsVisible');
    lead.hidden=false;
    until=expires=now+lifetime;
    fit()
  }
  function refresh(){
    const now=performance.now(),n=w.saga.stars.length;
    if(stars.textContent!==(n?String(n):''))stars.textContent=n||'';
    collect(now);
    if(now<hold)return;
    if(pending.length)pending=pending.filter(row=>now-row.at<lifetime);
    // A changed throne supersedes the previous result, even at 10x.
    const change=pending.length&&royal(pending[0].e);
    if(batch.length&&(now>=Math.min(until,expires)||change||!victory.hidden&&!royal(batch[0]))){
      clear();next=now+rest
    }
    if(batch.length)return;
    if(pending.length&&(change||now>=next)&&!document.hidden){
      present(now);return
    }
    if(blank()){
      if(!lead.hidden)return;
      kind.hidden=text.hidden=false;
      kind.textContent='开荒';text.textContent=assist.canObserve?'放下三十人，自动观世':'放下三十人，开辟世界';
      count.hidden=true;lead.title=text.textContent;lead.setAttribute('aria-label',lead.title);
      lead.hidden=false;feed.classList.add('newsVisible')
    }else if(!lead.hidden)clear()
  }
  lead.onpointerdown=()=>{hold=performance.now()+2000;scroll?.pause()};
  lead.onpointerup=lead.onpointercancel=lead.onpointerleave=()=>{
    if(hold&&scroll?.playState==='paused')scroll.play();
    hold=0
  };
  lead.onclick=()=>{
    if(batch.length){
      const stories=batch;
      clear();next=performance.now()+rest;
      openTale(stories[0],stories)
    }else if(blank()&&w.scatterMortals()){
      paused=false;if(assist.canObserve)sceneWatch.start();refresh()
    }
  };
  const observer=new ResizeObserver(fit);
  observer.observe(viewport);
  addEventListener('pagehide',()=>observer.disconnect());
  addEventListener('pageshow',()=>observer.observe(viewport));
  return {refresh,reset,get current(){return batch[0]}}
}

;
'use strict';
window.sagaView=(()=>{
  let owner,page='近闻';
  const set=(el,str)=>{if(el.textContent!==str)el.textContent=str};
  const priority=e=>(e.star?9:0)+(e.level===2?6:0)+
    (['神通','天下围剿','伏诛','了愿','破山'].includes(e.kind)?7:['独闯山门','千里寻仇','寻山立派','追夺至宝','叩关'].includes(e.kind)?4:
      ['悟招','绝式'].includes(e.kind)&&e.level===2?2:
      ['遇险','雪恨','争脉','陨落','渡劫','夺脉'].includes(e.kind)?3:
      ['拾遗','抵达','入山寻道'].includes(e.kind)?-2:0);
  const bulletin=createBulletin(eventPage,priority);
  $('#openSaga').onclick=()=>book();
  function refresh(){
    if(w!==owner){owner=w;page='近闻';bulletin.reset()}
    bulletin.refresh()
  }
  function person(p){
    const star=btn('',()=>{
      if(!w.livingRef(p))return starPage(w.starOf(p));
      note(w.starCommand(p));update();refresh()
    },'sagaStar');star.id='starPerson';
    function update(){set(star,w.starOf(p)?'★ 已收藏 · 取消收藏':p.wildForm?'☆ 收藏生灵 · 追看化形':'☆ 收藏此人 · 追看一生')}
    update();
    btn('随行观世 · 自动追看传人',()=>watch(p),'row').id='travelWith';
    if(!p.beast&&!p.home&&p.rank>=5){
      const art=w.stormRule(p),last=p.lastStorm,prior=last&&w.taleById(last.tale);
      const goal=p.job?.quest&&w.taleById(p.job.quest.tale);
      if(goal)item('此行 · '+goal.kind,()=>eventPage(goal),goal.msg).id='questStory';
      if(prior)item('上次出手 · '+fieldArts[last.art].name+'　›',()=>eventPage(prior),prior.msg).id='stormStory';
      else line('大神通 · '+art.name+'　方圆 '+art.radius+' 格。遇敌成群或攻山时可借灵息、地气发动。')
    }
  }
  function departed(p){
    const star=$('#starPerson'),travel=$('#travelWith');
    if(!star||!travel||star.dataset.departed)return;
    star.dataset.departed='true';
    const saved=w.starOf(p);
    const death=w.saga.news.find(e=>sagaSame(e.fall,p));
    star.hidden=!saved&&!death;
    set(star,saved?'★ 回看此人一生':'查看陨落经过');
    star.onclick=()=>saved?starPage(saved):eventPage(death);
    const heir=w.taleHeir(saved?.fall||death?.fall||{...sagaRef(p),killer:p.fellTo,item:p.lostRelic||p.item});
    travel.hidden=!heir;
    if(heir){
      set(travel,'随行观世 · '+heir.role+heir.p.name);
      travel.onclick=()=>watch(heir.p)
    }
  }
  function watch(p){
    if(!w.livingRef(p))return note('此人已离场');
    sceneWatch.start(p,true,true)
  }
  function viewPlace(a){
    select(0);center(a);scale=Math.max(8,scale);w.effect(a,'此地','#ffdf95')
  }
  function line(msg,cls=''){
    const block=document.createElement('p');block.className=cls;block.textContent=msg;body.append(block);return block
  }
  function item(label,action,caption=''){
    const el=btn('',action,'sagaRow');
    const head=document.createElement('span');head.textContent=label;el.append(head);
    if(caption){const desc=document.createElement('small');desc.textContent=caption;el.append(desc)}
    return el
  }
  function actor(p,label){
    if(!p)return;
    item((label?label+' · ':'')+p.name+'　'+w.realm(p),()=>{center(p);inspect(p);following=assist.canObserve},
      (w.sect(p.team)?.name||w.village(p.home)?.name||'山野')+' · '+p.action+'　›')
  }
  function taleRow(e,batch){
    const el=item(e.msg,()=>eventPage(e,batch),e.year+'年　'+(e.star?'★ ':'')+(e.level===2?'传奇 · ':'')+e.kind+'　›');
    if(e.level===2)el.classList.add('sagaEpic')
  }
  function book(which=page,offset=0){
    page=which;show('saga','风云录');
    info('<div id="sagaTabs"></div>');
    for(const name of ['近闻','收藏','传奇','遗迹']){
      const el=document.createElement('button');el.textContent=name;
      el.setAttribute('aria-pressed',String(name===which));el.onclick=()=>book(name);$('#sagaTabs').append(el)
    }
    const list=which==='近闻'?w.saga.news:which==='传奇'?w.saga.history:which==='收藏'?w.saga.stars:w.scars.slice().reverse();
    if(which==='近闻'){
      btn('观世 · 自动追看大事',()=>sceneWatch.start(null,false,true),'primary watchTool');
      spiritView.entries();
      btn('在空存档开荒 · 放下三十人',newPioneers).id='sagaPioneers';
      if(!list.length)line('天地初开，静候第一段传说。')
    }else if(which==='收藏'){
      if(!list.length)line('点地图上的小人，再点「收藏此人」。即使他陨落，也能从这里找到传人和仇家。')
    }else if(!list.length)line(which==='遗迹'?'山河无恙。斗法、攻山和天雷会留下遗迹。':'首度破境、开山灭宗、国战与仙帝陨落会记在这里。');
    if(offset)btn('‹ 较新记录',()=>book(which,offset-20));
    for(const e of list.slice(offset,offset+20)){
      if(which==='收藏'){
        const p=w.livingRef(e);
        item('★ '+e.name+' · '+(p?w.realm(p)+' · '+p.action:'已故'),()=>starPage(e),e.notes[0]?.msg||'自第 '+e.since+' 年收藏')
      }else if(which==='遗迹'){
        item(e.year+'年 · '+e.kind+'遗址'+(e.team?'　'+w.sect(e.team)?.name:''),()=>scarPage(e),
          (e.salvaged?e.salvaged+'已拾遗':'尚有灵材可拾')+' · 约'+(e.until-w.year)+'年后复绿')
      }else taleRow(e)
    }
    if(offset+20<list.length)btn('更早记录 ›',()=>book(which,offset+20));
    btn('山海志',journal)
  }
  function scarPage(h){
    show('sagaScar',h.kind+'遗址');
    line('第'+h.year+'年留下的遗迹 · '+h.cells.length+'格受损。'+
      (h.salvaged?h.salvaged+'已拾走灵材。':'灵材尚在，路过的修士可以拾取。')+
      '预计第'+h.until+'年复绿。','sagaNote');
    btn('定位遗址',()=>viewPlace(h),'primary').id='locateScar';
    const e=w.taleById(h.tale);
    if(e)taleRow(e);
    for(const after of w.saga.news.filter(a=>a.cause&&a.cause===h.tale).slice(0,3))taleRow(after);
    btn('返回遗迹',()=>book('遗迹'))
  }
  function legacy(f){
    const killer=w.livingRef(f.killer),rows=w.traces(f);
    const relic=f.item&&w.people.find(a=>a.item?.id===f.item.id);
    line(f.year+'年离世'+(f.killer?' · 凶手 '+f.killer.name+(killer?'':'（已离场）'):'')+
      (f.title?' · 留下《'+f.title+'》':'')+(f.item?' · 遗宝 #'+f.item.id+(relic?' 在'+relic.name+'手中':' 已离开随身行囊'):''),'sagaNote');
    if(killer)actor(killer,'凶手');
    if(relic&&relic!==killer)actor(relic,'遗宝现主');
    const family=rows.filter(r=>r.p!==killer&&r.tags.some(t=>['亲传','子嗣','转世','持原卷','承续改本','灵脉悟卷'].includes(t)));
    for(const r of family.slice(0,8))actor(r.p,r.tags.join(' · '));
    if(!family.length&&!killer&&!relic)line('尚未找到在世的传人。')
  }
  function starPage(s){
    if(!s)return book('收藏');
    show('sagaStar',s.name+' · 一生');
    const p=w.livingRef(s);
    if(p){
      btn('随行观世 · 追看此人',()=>watch(p),'primary watchTool');
      actor(p,'在世');
      if(p.wildForm)btn('万灵谱 · 查看同族',()=>spiritView.book(p.species));
      else if(!p.beast)btn('查看生平与师承',()=>biography(p))
    }
    if(s.fall)legacy(s.fall);
    for(const e of s.notes)taleRow(e);
    btn('取消收藏',()=>{w.starCommand(s);book('收藏')});
    btn('返回收藏',()=>book('收藏'))
  }
  function eventPage(e,batch){
    show('sagaEvent',e.year+'年 · '+e.kind);
    line(e.msg,'sagaNote');
    if(w.kingdoms&&(e.nations||e.kind==='一统'))btn('查看五国战况',()=>kingdomView.book());
    const p=w.taleSuccessor(e),heir=e.fall&&w.taleHeir(e.fall);
    if(p){
      btn('随行观世 · '+(heir?heir.role:'')+p.name,()=>watch(p),'primary watchTool').id='trackTale';
      const favorite=btn(w.starOf(p)?'★ 查看'+p.name+'的一生':'☆ 收藏'+p.name,()=>{
        if(!w.starOf(p))note(w.starCommand(p));
        starPage(w.starOf(p))
      });
      favorite.id='starTale'
    }
    if(e.art)btn('查看术法树 · '+w.artName(e.art),()=>spiritView.tree(p&&!p.beast?p:null,e.art));
    if(e.species)btn('万灵谱 · '+spiritKinds[e.species].name,()=>spiritView.book(e.species));
    if(Number.isFinite(e.x))btn('定位事发地',()=>viewPlace(e));
    if(e.fall)legacy(e.fall);
    if(e.to!=null&&w.springs[e.to])btn('查看灵脉 · '+w.springName(w.springs[e.to]),()=>{const a=w.springs[e.to];center(a);inspect(a)});
    if(!e.fall)for(const a of e.actors)actor(w.livingRef(a),'当事人');
    const related=w.saga.news.filter(q=>q.id!==e.id&&!batch?.includes(q)&&(q.cause===e.id||e.cause===q.id||
      q.actors.some(r=>e.actors.some(t=>sagaSame(t,r)))));
    const before=w.taleById(e.cause);
    if(before&&!batch?.includes(before)&&!related.some(a=>a.id===before.id))related.unshift(before);
    if(batch?.length>1){
      info('<h3>同期大事 · 另有 '+(batch.length-1)+' 条</h3>');
      for(const other of batch)if(other!==e)taleRow(other,batch);
      btn('查看历代传奇',()=>book('传奇'))
    }
    if(related.length||!before&&e.before){
      line('前因与后续');
      if(!before&&e.before)line(e.before.year+'年 · '+e.before.msg,'sagaNote');
      related.sort((a,b)=>Number(b.cause===e.id||e.cause===b.id)-Number(a.cause===e.id||e.cause===a.id));
      for(const a of related.slice(0,5))taleRow(a)
    }
    if(w.people.length||w.ecology.creatures.length)btn('继续自动观世',()=>sceneWatch.start(null,false,true),'watchTool');
    btn('返回风云录',()=>book())
  }
  function ground(b,t){
    for(const h of w.scars){
      const x=Math.round(h.x*U),y=Math.round(h.y*U);
      const margin=(h.r+8)*scale;
      if(X(h.x)<-margin||X(h.x)>width+margin||Y(h.y)<-margin||Y(h.y)>height+margin)continue;
      const old=w.year-h.year,green=h.until-w.year<=4;
      const lightning=h.kind==='雷泽',swords=h.kind==='剑冢',pit=h.kind==='陨坑';
      const cold=h.kind==='冰裂'||lightning||swords,divine=h.kind==='帝陨'||h.kind==='仙陨';
      if(pit&&!green){
        oval(g,x,y,22,10,'#452d32');oval(g,x,y-2,20,8,'#88493b');
        oval(g,x,y-1,16,7,'#31242b');oval(g,x,y,10,4,old<4?'#da5c2a':'#573337');
        b(x-4,y-4,8,5,'#351f2b');b(x-3,y-5,5,2,'#d08254')
      }
      for(let n=0;n<7;n++){
        const [k]=h.cells[Math.floor((.06+n*.14)*h.cells.length)];
        const l=k%W*U,r=Math.floor(k/W)*U;
        oval(g,l,r,4,1,'#291c2877');
        b(l-2,r-1,5,1,cold?'#8fbcbe':'#513534');b(l,r-4,2,4,cold?'#b9eafa':'#413439');
        b(l-1,r-4,2,1,cold?'#f5ffff':'#9c6a4a');
        if(green){b(l-2,r-5,4,2,'#73a843');b(l,r-6,2,2,'#ccdb67')}
        else if(lightning){
          b(l-3,r,8,2,'#49356b');b(l-1,r-3,3,4,'#9787e3');
          if(old<4&&Math.sin(t*4+n*2)>.2){
            b(l,r-8,2,4,'#c0beff');b(l+1,r-5,3,2,'#e2fbff');b(l+2,r-4,2,3,'#b7bfff')
          }
        }else if(swords){
          const tilt=n%2?1:-1;
          b(l,r-8,1,8,'#cdfcff');b(l+tilt,r-10,1,5,'#32737a');
          b(l+tilt-2,r-8,5,1,'#e9bc62');b(l+tilt,r-11,1,3,'#432f32')
        }else if(old<3&&(cold||divine)){
          const lift=(t*5+n*3)%12;
          b(l+Math.sin(t+n)*3,r-5-lift,1,2,cold?'#dffbff':'#ffe786')
        }else if(old<3){
          const fire=3+Math.round(1.6*Math.sin(t*9+n));
          b(l-2,r-fire,5,fire,'#ca482a');b(l-1,r-fire-2,2,fire+1,'#fe7b32');
          b(l,r-3,2,3,'#ffe272');b(l+1,r-fire-3,1,1,'#ffbe4c');
          const drift=(t*7+n*5)%15;
          b(l+Math.sin(t+n)*2,r-5-drift,3,3,'#49363566')
        }
      }
      if((divine||swords||h.kind==='剑痕')&&!green){
        g.save();g.translate(x,y);g.rotate(.38);
        const gold=divine?'#ffda86':'#97c9ca';
        b(-2,-15,4,15,'#4c4354');b(-1,-14,2,14,gold);b(-1,-13,1,13,'#fff5dc');
        b(-5,-16,10,2,'#5e3839');b(-4,-16,8,1,gold);b(-1,-20,2,5,'#854044');
        b(-1,-21,2,2,gold);g.restore()
      }
      if(!h.salvaged){
        const l=x+4,r=y+6+Math.round(Math.sin(t*3));
        b(l-2,r-3,5,4,'#422f25');b(l-1,r-3,3,3,'#ffd066');b(l,r-4,1,4,'#fff3b7')
      }
    }
    for(const v of w.springs)if(v.dormant){
      const x=Math.round(v.x*U),y=Math.round(v.y*U);
      oval(g,x,y,13,6,'#633d30');oval(g,x,y,10,4,'#b2744d');oval(g,x,y,7,3,'#382e30');
      for(let i=-2;i<=2;i++){
        b(x+i*4-1,y-5+Math.abs(i),3,5,'#463637');b(x+i*4-1,y-6+Math.abs(i),2,2,'#f39a5c')
      }
      b(x-1,y-10,2,6,'#ffce87');b(x-1,y-3,2,2,'#ffe7aa')
    }
  }
  function marks(t){
    if(window.mapHud?.clean||window.rivalView?.live)return;
    g.save();g.lineWidth=1.6;
    for(const s of w.saga.stars){
      const p=w.livingRef(s);if(!p)continue;
      const a=residentPose(p),x=X(a.x),y=Y(a.y);
      if(x<0||x>width||y<0||y>height)continue;
      g.strokeStyle='#fff09e';g.beginPath();g.ellipse(x,y,Math.max(8,scale*2),Math.max(4,scale*.7),0,0,Math.PI*2);g.stroke();
      g.font='bold 16px sans-serif';g.textAlign='center';g.strokeStyle='#543222';g.fillStyle='#ffe173';
      const top=y-Math.max(12,scale*6)-Math.sin(t*3)*2;g.strokeText('★',x,top);g.fillText('★',x,top)
    }
    const focusEvent=window.sceneWatch?.active?window.sceneWatch.location:bulletin.current;
    if(focusEvent?.level&&owner===w&&Number.isFinite(focusEvent.x)&&!mode&&!tool){
      const x=X(focusEvent.x),y=Y(focusEvent.y),c=focusEvent.level===2?'#ffd681':'#95ffed';
      g.strokeStyle=c;g.beginPath();g.arc(x,y,14+5*(1+Math.sin(t*3)),0,Math.PI*2);g.stroke();
      if(focusEvent.to!=null&&focusEvent.from){
        const v=w.springs[focusEvent.to];
        if(v){
          g.setLineDash([5,5]);g.lineDashOffset=-t*15;g.beginPath();g.moveTo(X(focusEvent.from[0]),Y(focusEvent.from[1]));
          g.lineTo(X(v.x),Y(v.y));g.stroke()
        }
      }
    }
    g.restore()
  }
  async function newPioneers(){
    try{
      const n=[1,2,3].find(i=>i!==slot&&thunderToy.storage.getItem(slotKey(i))===null);
      if(!n){slots();note('没有空存档，可在存档页选择重新开辟');return}
      const next=new World(freshWorldSeed(w.seed),true);next.scatterMortals();
      await enterSlot(n,next,true);
      if(w===next&&assist.canObserve)sceneWatch.start()
    }catch{note('存档无法读取，请检查本地空间')}
  }
  const api={book,refresh,person,departed,starPage,eventPage,scarPage,ground,marks,priority,newPioneers};
  refresh();return api
})();

;
﻿'use strict';
// The traveller and the map agree on road forks. A private, one-field cache
// leaves simulation path order, random rolls and save slots untouched.
const wayfinder=(()=>{
  const sign=$('#waySign'),arrow=sign.querySelector('i'),name=sign.querySelector('b'),detail=sign.querySelector('small');
  const scratch=new Map();
  let owner,revision,stamp,route,nearScale,subject,box;
  function covers(x,y,width,height){
    return !sign.hidden&&box&&x+width/2>box.left-4&&x-width/2<box.right+4&&
      y+height/2>box.top-5&&y-height/2<box.bottom+6
  }
  const put=(node,text)=>{if(node.textContent!==text)node.textContent=text};
  function restore(){
    if(nearScale){
      scale=nearScale;nearScale=0;
      if(subject){cx=subject.x;cy=subject.y}
    }
    if(sign.getAttribute('aria-pressed')!=='false')sign.setAttribute('aria-pressed','false')
  }
  function clear(){
    if(!sign.hidden||nearScale){restore();sign.hidden=true}
    subject=null;route=null
  }
  function destination(p,a){
    if(p.job?.quest)return a.name||(p.job.quest.kind==='found'?'立派之地':p.job.social);
    if(p.prowl)return p.prowl.back?'山中巢穴':w.village(p.prowl.village).name+'粮仓';
    if(hillMap.sheltering(p))return '村后避险处';
    if(p.duty?.mine&&!p.duty.returning&&!p.duty.cargo)return '玄铁矿';
    if(p.job?.journeyVein!=null&&w.springs.includes(a))return w.springName(a);
    if(a.name)return a.name;
    if(a.kind&&w.sites.includes(a))return siteTitle(a);
    return w.springs.includes(a)?'灵脉':p.job?.social||'目的地'
  }
  function trace(p,a){
    const j=p.job;
    const points=[{x:p.x,y:p.y}];
    const boat=j?.aboard&&w.boats?.find(b=>b.guest===p.uid);
    if(boat){
      for(let i=boat.i;i>=0&&i<boat.path.length;i+=boat.back?-1:1)points.push(w.point(boat.path[i]))
    }else if(p.beast||p.rank<3||j?.sparedBy||j?.gaoler&&w.person(j.gaoler)?.rank<3){
      if(!w.dry(a.x,a.y)||!w.dry(p.x,p.y))return;
      const end=w.tile(a),paved=!p.beast&&w.roads?.length?w.pavedRoads():null;
      let cell=w.tile(p);
      const field=w.field(a,cell,scratch,1);
      if(!field[cell])return;
      while(cell!==end){
        const step=w.nextLandCell(cell,field,paved);
        if(field[step]>=field[cell])return;
        cell=step;points.push(w.point(cell))
      }
    }
    points.push({x:a.x,y:a.y});
    let left=p.x,right=p.x,top=p.y,bottom=p.y,distance=0;
    for(let i=1;i<points.length;i++){
      const q=points[i];
      distance+=dist(points[i-1],q);
      left=Math.min(left,q.x);right=Math.max(right,q.x);top=Math.min(top,q.y);bottom=Math.max(bottom,q.y)
    }
    return {points,left,right,top,bottom,n:Math.ceil(distance),name:destination(p,a),boat:!!boat}
  }
  function frame(){
    if(!route||!nearScale)return;
    const {left,right,top,bottom}=route;
    const safe=mapLife.hudRect();
    const seat=mapLife.hudBounds().find(a=>a.id==='watchSeat');
    const clear=window.mapHud?.clean;
    const y2=(clear?safe.bottom:seat?.top??safe.bottom-144)-22;
    const y1=clear?safe.top+32:Math.min(y2-32,safe.height<=510?safe.top+123:Math.max(safe.top+150,(box?.bottom||0)+31));
    const x1=safe.left+44,x2=safe.right-90;
    scale=Math.min(nearScale*.86,9.2,(x2-x1)/Math.max(1,right-left),Math.max(42,y2-y1)/Math.max(1,bottom-top));
    cx=(left+right)/2+(width-x1-x2)/(2*scale);
    cy=(top+bottom)/2+(height-y1-y2)/(2*scale)
  }
  function update(p){
    if(!p||(!p.job&&!p.duty&&!hillMap.active(p))){clear();return false}
    if(owner!==w){clear();owner=w;revision=null}
    if(revision!==w.revision){
      // An unrelated village can change the map while we follow a traveller.
      // Recompute the path, retaining the player's zoom while it is viable.
      revision=w.revision;stamp=undefined;scratch.clear()
    }
    if(p!==subject||stamp!==w.time){
      if(subject!==p){clear();subject=p}
      stamp=w.time;
      const a=mapLife.target(p);
      route=a&&Number.isFinite(a.x+a.y)&&dist(p,a)>4?trace(p,a):null;
      if(!route){restore();sign.hidden=true;return false}
      const angle=Math.atan2(a.y-p.y,a.x-p.x);
      arrow.style.transform='rotate('+angle+'rad)';
      if(name.textContent!==route.name){put(name,route.name);box=null}
      const title=route.name+' · 路程约 '+route.n+' 格';
      if(sign.title!==title)sign.title=title
    }
    if(!route)return false;
    const a=route.points[route.points.length-1];
    const show=nearScale||Math.abs(a.x-p.x)*scale>width/2-58||Math.abs(a.y-p.y)*scale>height/2-154;
    if(sign.hidden===!!show){sign.hidden=!show;box=null}
    if(show){
      put(detail,route.n+'格 · '+(nearScale?'回近景':'看全程'));
      box??=sign.getBoundingClientRect();
      if(nearScale){frame();return true}
    }
    return false
  }
  function draw(t,mark=false){
    if(!route||!subject)return;
    const pts=route.points,last=pts[pts.length-1];
    const color=route.boat?'#91fff2':'#ffe483';
    g.save();
    if(!mark){
      g.lineJoin='round';g.lineCap='round';
      g.beginPath();g.moveTo(X(pts[0].x),Y(pts[0].y));
      for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i].x),Y(pts[i].y));
      g.strokeStyle='#163436a8';g.lineWidth=4;g.stroke();
      g.setLineDash([4,7]);g.lineDashOffset=-t*21;g.lineWidth=2.1;g.strokeStyle=color;g.stroke();
      g.restore();return
    }
    g.setLineDash([]);
    const x=X(last.x),y=Y(last.y),r=10+Math.sin(4*t)*1.8;
    g.beginPath();g.ellipse(x,y,r,r*.64,0,0,Math.PI*2);
    g.lineWidth=4;g.strokeStyle='#173033';g.stroke();
    g.lineWidth=2;g.strokeStyle=color;g.stroke();
    g.fillStyle='#143737';g.strokeStyle=color;g.lineWidth=1.8;
    g.beginPath();g.moveTo(x,y-3);g.lineTo(x-6,y-12);g.lineTo(x+6,y-12);g.closePath();g.fill();g.stroke();
    g.restore()
  }
  sign.onclick=()=>{
    if(!subject||!route)return;
    if(nearScale)restore();
    else {nearScale=scale;sign.setAttribute('aria-pressed','true');frame()}
    update(subject)
  };
  return {update,clear,draw,restore,covers,invalidate(){box=null},get overview(){return !!nearScale}}
})();


;
﻿'use strict';
// Observer camera.  No dice rolls, tasks, timers in the save, or changes to simulation speed.
const watcher=(()=>{
  const seat=$('#watchSeat'),toggle=$('#watch'),title=$('#watchName'),subtitle=$('#watchDetail'),category=$('#watchGroup');
  const groups=['众生','宗门','凡间','修行','风波'];
  let previous,subject,owner,elapsed=0,lastTick=-1,group=0,job,lastLife,lastNews,endAt=0;
  const recent=[];
  let thread=false,leg=0,cart,box,petition;
  let locked=null,cut=null,cutUntil=0,observed=0,change=null;
  let stormShot,stormRest=0,queuedHighlight;
  const onTheWay=p=>p?.hp>0&&!p.conjure&&(p.job?.journeyVein!=null&&!p.job.arrived||
    p.job?.quest&&!p.job.quest.arrived&&p.action===p.job.social);
  let lastStory=null,airTick=-1,storyRun=0;
  const seenStories=new Set();
  const activity=p=>p?.prowl||p?.job||p?.duty||(p?.beast&&p.riceDebt)||null;
  // Resolve handovers from live ids only. A different cart, prisoner, grain sack or
  // treaty on the same route is a different story.
  function rememberCargo(p,j){
    cart=j?.convoy||w.person(j?.guardFor)?.duty?.convoy;
    box=j?.box||j?.haul?.id
  }
  function bearer(q,caught){
    const cell=q?.job,h=w.person(cell?.letter?.runner);
    if(cell?.jailed&&cell.caught===caught&&h?.job?.writ===q.uid&&h.job.caught===caught)return h
  }
  function successor(p,j,waiting=false){
    if(!j)return;
    const now=w.person(p.uid),task=activity(now);
    if(j.handed){
      const host=w.person(j.host);
      if(host?.job?.fairLot?.carrier===p.uid&&host.job.fair===j.fair)return host
    }
    if(j.receipt&&w.time-j.receipt.at<=48){
      const r=j.receipt;
      return w.people.find(h=>h.job?.pickFair&&h.job.vendor===r.destination&&h.job.goods===r.goods&&
        h.job.manifest===r.id)
    }
    if(j.shieldMate&&w.person(j.shieldMate)?.job?.sparedBy===p.uid)return w.person(j.shieldMate);
    if(task?.sparedBy&&task!==j){
      const h=w.person(task.sparedBy);
      return h?.job?.shieldMate===p.uid?h:now
    }
    if(j.care&&task?.petition===j.care)return now;
    if(j.petition){
      const s=w.sect(j.team),t=w.sect(j.foreign);
      const q=w.person(j.petition),cell=q?.job;
      if(cell?.letter?.healer===p.uid&&cell.caught===j.caught){
        const runner=bearer(q,j.caught);
        if(runner)return runner;
        if(waiting&&cell.letter.until>w.time)return q
      }
      if(s&&t&&w.appeal(s,t)?.debtor===j.petition){
        const envoy=w.people.find(a=>a.team===s.id&&a.job?.talk&&a.job.foreign===t.id&&w.person(a.job.talk)?.job?.talk===a.uid);
        if(envoy&&cell?.letter?.healer===p.uid&&cell.caught===j.caught)
          petition={id:q.uid,healer:p.uid,caught:cell.caught,host:s.id,home:t.id,until:cell.letter.until};
        return envoy
      }
    }
    // An envoy can leave the table just as the peace comes into force. The
    // subject is still this prisoner's petition, not the envoy's next errand.
    if(j.talk&&petition&&j.team===petition.host&&j.foreign===petition.home&&w.time<petition.until){
      const q=w.person(petition.id),cell=q?.job;
      if(cell?.caught===petition.caught){
        if(cell.letter?.healer===petition.healer)return bearer(q,petition.caught)||q;
        if(cell.homeward&&cell.writFrom)return q
      }
    }
    if(j.writ){
      const q=w.person(j.writ);
      if(q?.job?.writFrom===p.uid&&q.job.caught===j.caught)return q
    }
    const prisoner=j.gaoler||j.captive&&p.uid;
    if(prisoner){
      const caught=j.captive?j.caught:w.person(prisoner)?.job?.caught;
      const helper=w.people.find(a=>[a.job?.care,a.job?.pardon,a.job?.rescue,a.job?.ransom].includes(prisoner)&&
        (a.job.caught==null||a.job.caught===caught));
      if(helper)return helper;
      const q=w.person(j.gaoler);
      if(q?.job?.jailed&&q.job.keeper===p.uid)return q
    }
    if(j.ward&&w.person(j.ward)?.job?.trial)return w.person(j.ward);
    if(box)return w.people.find(h=>h.job?.haul?.id===box);
    const raider=j.rob?now:w.person(cart?.raider),haul=raider?.job?.haul;
    if(haul?.stolenFrom&&(j.rob||haul.stolenFrom===p.home)){
      const hunter=w.person(haul.pursuer);
      return hunter?.job?.box===haul.id?hunter:raider
    }
    if(j.guardFor&&w.person(j.guardFor)?.duty?.convoy===cart&&cart)return w.person(j.guardFor);
    if(j.store&&j.den||j.repel){
      const id=j.repel||p.uid,b=w.person(id);
      if(b?.riceDebt||b?.job?.rain)return b;
      const h=w.people.find(a=>a.duty?.grain&&a.duty.source===id);
      if(h)return h;
      if(j.repel&&b?.prowl)return b
    }
    if(j===now?.riceDebt&&now.job?.rain)return now;
    if(j.torch){
      const a=w.lanterns[j.torch];
      if(a&&!a.lit)return w.carrier(a)
    }
  }
  function scene(p){
    const j=p.job,d=p.duty;
    if(p.demon)return [4,p.demon.born+32>w.time?182:108];
    if(j?.lordHunt)return [4,119];
    if(j?.protectCountry)return [4,p.rank===20?158:107];
    if(p.chosenAt===w.year||p.talentAt===w.year||p.rebornAt===w.year)return [3,115];
    if(j?.rift)return [4,j.present===w.time?129:81];
    if(p.conjure)return [4,185];
    if(j?.quest)return [4,j.quest.arrived?144:110];
    if(p.wildForm)return [3,p.shaping?139:p.cargo||p.seeker?84:p.lastGift&&w.time-p.lastGift<14?98:21];
    if(p.species&&p.shaped===w.year)return [3,132];
    if(p.spellTrace?.branch&&p.spellTrace.until>w.time)return [3,108];
    if(j?.journeyVein!=null)return [3,j.arrived?64:j.social==='越境夺脉'?108:81];
    if(p.prowl)return [2,p.prowl.grain?117:p.prowl.wait?113:p.prowl.back?44:84];
    if(j?.rain)return [3,j.wait?122:93];
    if(d?.repel||d?.grain)return [2,d.grain?105:d.stood?115:78];
    if(hillMap.sheltering(p))return [2,51];
    if(d?.thank)return [2,d.wait?119:d.returning?38:82];
    if(j?.writ)return [1,j.wait?124:j.sealed?114:90];
    if(j?.writFrom)return [1,71];
    if(j?.petition)return [4,j.wait?120:94];
    if(j?.care)return [4,j.wait?116:80];
    if(j?.reunion)return [1,j.wait?119:103];
    if(j?.pickFair)return [1,j.wait?119:j.fairLot?90:62];
    if(d?.unload)return [2,d.goods?82:d.hits?101:59];
    if(j?.shieldMate)return [4,127];
    if(j?.sparedBy)return [4,97];
    if(j?.rob||j?.recoverGoods)return [4,j.wait?117:90];
    if(j?.haul?.stolenFrom)return [4,92];
    if(d?.convoy)return [2,p.action==='守住货担'?108:d.convoy.guard?71:46];
    if(d?.guardFor)return [2,p.action==='迎战劫匪'?112:52];
    if(j?.clinic)return [2,j.patient?109:j.open?51:81];
    if(j?.torch||d?.torch)return [3,p.action==='点亮心灯'?117:87];
    if(j?.pardon||j?.appointment)return [4,j.wait?110:91];
    if(j?.repay)return [4,j.wait?99:70];
    if(j?.campaign||j?.relief)return [2,j.arrived||j.wait?103:75];
    if(j?.front)return [1,j.front===p.uid?j.rally?73:86:j.cargo?68:18];
    if(j?.border)return [1,p.action==='界碑议事'?104:j.cargo?76:55];
    if(j?.restore)return [1,p.action==='重立祖庭'?106:82];
    if(j?.studyScroll)return [3,j.wait?83:54];
    if(j?.rootStudy)return [3,76];
    if(spellView.trace(p)?.power)return [3,120];
    if(j?.smithUid)return [3,j.wait?96:68];
    if(spellView.trace(p))return [3,spellView.trace(p).heal?98:91];
    if(j?.talk||j?.ransom||j?.rescue||j?.levy||j?.gaoler||j?.branch||j?.office||j?.haul||j?.cache)
      return [1,j.wait||j.cargo||j.haul?88:63];
    if(j?.spy||j?.plot||j?.demon||j?.comfort||j?.leverage||j?.contest||j?.exile||j?.foe||j?.hallVisit&&j.rival)
      return [4,j.wait||j.round||j.demon?94:68];
    if(j?.shift||p.molt||j?.trial||p.awakeUntil>w.time)return [3,100];
    if(j?.ferry&&j.aboard||d?.army||d?.challenger||d?.teacher||j?.recruit)return [2,d?.round||j?.wait||j?.aboard||p.action==='列阵攻城'?86:56];
    if(d?.market||d?.migrate||d?.to||d?.route||d?.mine||p.martial&&p.action==='村口练武')return [2,43];
    if(p.home)return [2,12];
    if(j?.fair||j?.meeting||j?.watch||j?.pupils||j?.hunt||j?.guard||j?.escort)return [1,j.wait?80:59];
    if(j?.hallVisit||j?.visit||j?.peer||j?.site||j?.ward||j?.hall||p.action==='吞吐灵气')return [3,j?.wait?73:47];
    if(p.action==='斗法'||p.action==='降妖'||p.action==='攻山'||p.action==='寻仇')return [4,p.enemy||p.hp<55?109:78];
    if(j?.captive)return [1,18];
    return [p.team?1:3,p.rank>1?11:3]
  }
  function caption(p){
    const j=p.job,d=p.duty;
    if(p.demon)return w.realm(p)+' · '+p.demon.skill+' · '+p.action;
    if(j?.rift)return j.name+' · '+p.action+' · 封印 '+Math.floor(w.riftGate(j.rift)?.seal||0)+'%';
    if(j?.lordHunt)return '讨魔令 · 追击'+j.name;
    if(j?.protectCountry)return w.allegiance(p)+'族 · '+p.action+' · '+j.name;
    if(p.chosenAt===w.year||p.talentAt===w.year||p.rebornAt===w.year)return p.folk+'族 · '+w.lifeTags(p).join(' · ');
    if(p.conjure)return w.realm(p)+' · '+fieldArts[p.conjure.art].name+'将在阵内落下';
    if(j?.quest){
      const a=w.questDestination(p);
      return j.social+(a?' · '+(a.name||'新山址')+' '+Math.ceil(dist(p,a))+' 格':'')
    }
    if(p.wildForm)return spiritView.progress(p);
    const q=w.person(j?.pardon||j?.repay||j?.talk||j?.link||j?.gaoler||j?.rescue||j?.ransom||j?.opponent||j?.plot||j?.foe||j?.demon||j?.peer);
    const sect=w.sect(p.team);
    const magic=spellView.trace(p);
    if(j?.journeyVein!=null&&!magic){
      const v=w.springs[j.journeyVein];
      if(v)return w.springName(v)+' · '+(j.arrived?'修为 '+Math.floor(p.xp)+' / '+w.need(p):'还要走 '+Math.ceil(dist(p,v))+' 格')
    }
    if(magic?.power)return w.powerRule(magic.power).name+' · '+magic.detail+'　灵息 '+p.spirit+'/'+w.spiritLimit(p);
    if(magic?.branch)return spells[magic.kind].name+' · '+magic.branch+(magic.heal?' 疗愈 ':' → ')+magic.name+'　灵息 '+p.spirit+'/'+w.spiritLimit(p);
    if(magic?.aid)return magic.aid.name+' · '+magic.aid.who+'　灵息 '+p.spirit+'/'+w.spiritLimit(p);
    if(magic)return (magic.relic?'借宝 · ':'')+spells[magic.kind].name+(magic.heal?' · 援护 ':magic.counter?' · 克制 ':' → ')+magic.name+'　灵息 '+p.spirit+'/'+w.spiritLimit(p);
    if(j?.smithUid)return j.name+' · '+spells[j.rune].name+'　'+(j.wait?'守炉 '+j.wait+'/'+kilnTicks:'距炉 '+Math.round(dist(p,j))+' 格');
    if(j?.rootStudy&&p.rootAim)return '参悟 '+spells[p.rootAim].name+'　'+Math.floor(p.insight||0)+' / '+w.insightNeeded(p);
    if(hillMap.active(p))return hillMap.detail(p);
    if(d?.thank)return d.returning?'谢礼未送出 · 返回'+w.village(p.home).name:'两份干粮 → '+(w.person(d.thank)?.name||'故人');
    if(j?.writ)return (w.person(j.writ)?.name||'伤俘')+'的放行令 · '+(j.sealed?j.wait?'验令 '+j.wait+'/8':'送往囚舍':j.wait?'盖印 '+j.wait+'/5':'回山取印');
    if(j?.writFrom)return (w.person(j.writFrom)?.name||'故人')+'持令放归 · 归往'+j.name;
    if(j?.letter&&j.letter.until>w.time)return w.sect(j.by).name+'囚舍 · '+(bearer(p,j.caught)?'放行令在途':'等候止战书回音');
    if(j?.petition)return (w.person(j.petition)?.name||'伤俘')+'的止战书 → '+j.name;
    if(j?.care)return (j.cargo?'带上灵草':'回库取药')+' · 为敌俘'+(w.person(j.care)?.name||'故人')+'疗伤';
    if(j?.reunion)return '旧恩说和 · '+sect.name+' 与 '+w.sect(j.foreign).name;
    if(j?.fair)return fairDetail(p);
    if(j?.aboard){
      const b=w.boats?.find(a=>a.guest===p.uid);
      if(b)return (b.back?'返航':'游学')+' · '+b.goods+' → '+w.village(b.back?b.from:b.to).name
    }
    if(d?.unload)return w.village(p.home).name+' · '+(d.goods?'运送'+d.goods+'入村':'接应'+w.village(d.unload).name+'的商船');
    if(j?.shieldMate)return j.link+' '+j.name+' · '+(j.met?'护送出阵':'挡下'+(w.person(j.attacker)?.name||'同门')+'一剑');
    if(j?.sparedBy)return (w.person(j.sparedBy)?.name||'旧识')+'出手搭救 · 归往'+j.name;
    if(j?.torch||d?.torch){
      const a=lightMap.site(p);if(a)return a.name+' · '+(p.uid===a.witness?'因'+a.kind+'许愿':'替'+a.witnessName+'传灯')
    }
    if(d?.convoy||d?.guardFor||j?.rob||j?.recoverGoods||j?.haul?.stolenFrom)return convoyDescription(p);
    if(j?.clinic){
      const v=w.village(j.clinic);
      return v.name+' · '+(j.patient?'救治 '+(w.person(j.patient)?.name||'乡勇'):j.cargo?j.cargo.n+' 株灵草':w.villagers(v).filter(a=>w.injured(a)).length+' 人负伤')
    }
    if(j?.pardon)return '囚舍 · 营救'+(q?.name||'故人')+(j.wait?' · 开锁 '+j.wait+'/14':'');
    if(j?.repay)return '谢礼 · 两份灵材 → '+(q?.name||'故人');
    if(j?.appointment&&q){
      if(q.job?.until!==j.appointment)return '对方已离开 · 错过时机';
      return q.name+' · '+(q.job.studyScroll?'研读《'+w.studyName(q)+'》':q.job.rally?'正在点兵':'率队出征')+(j.wait?' · '+j.wait+'/8':'')
    }
    if(j?.campaign)return w.nation(w.village(j.homeSide))+' · '+j.name+' · '+(j.arrived?'阵前应援':'距战场 '+Math.ceil(dist(p,j))+' 格');
    if(j?.relief)return (j.cargo?j.cargo.n+' 石赈粮':'回山取粮')+' → '+w.village(j.relief).name;
    if(j?.front){
      const party=w.frontParty(w.person(j.front));
      return sect.name+' · '+party.length+' 人'+(j.rally?'集结':' → '+(j.spring!=null?'灵脉':w.sect(j.foreign).name))+
        (party.some(q=>q.job.cargo)?' · 携粮':'')
    }
    if(j?.border)return sect.name+' 与 '+w.sect(j.foreign).name+' · '+(j.cargo?'携礼 '+j.cargo.n+supplies[j.cargo.key]:'协商借脉');
    if(j?.studyScroll){
      return j.name+' · 《'+w.studyName(p)+'》'+(j.wait?' '+Math.min(99,Math.round(j.wait*100/w.studyTicks(sect)))+'%':'')
    }
    if(j?.restore)return w.sect(j.restore).name+'旧址 · '+w.people.filter(q=>q.job?.restore===j.restore&&q.action==='重立祖庭').length+' 人到场';
    if(j?.talk)return (sect?.name||'')+' 与 '+w.sect(j.foreign).name+' · '+(j.wait?'议定条款':'前往会盟台');
    if(j?.levy||j?.ransom)return (j.cargo?j.cargo.n+supplies[j.cargo.key]:'筹措中')+' → '+(q?.name||w.sect(j.foreign)?.name||'山门');
    if(j?.captive)return w.sect(j.from).name+' → '+w.sect(j.by).name+'囚舍';
    if(j?.gaoler)return (q?.name||'俘虏')+' → '+sect.name+'囚舍';
    if(j?.office)return officeNames[j.office]+'之印 · 对手 '+(q?.name||'已退场');
    if(j?.branch)return (j.reclaim?j.name:w.camp(p)||sect.name)+' · '+w.people.filter(h=>h.job?.branch===j.branch&&dist(h,j)<=2).length+' 人到场';
    if(j?.meeting)return sect.name+' · '+(w.camp(p)||'门人集议');
    if(j?.spy==='gate')return '为'+w.sect(j.patron).name+'接应 · '+sect.name+'山防 '+Math.ceil(sect.fort);
    if(j?.haul)return j.haul.name+' → '+sect.name;
    if(j?.trial)return w.trialRule(p).title+' · '+ascendView.wave(p);
    if(j?.demon)return '因'+(q?.name||'同门')+'生妒 · '+(w.people.some(h=>h.job?.comfort===p.uid)?'亲友护心':
      w.wardChance(p)&&p.mind.points>=mindCost.ward?'元神护心 '+Math.round(w.wardChance(p)*100)+'%':'独抗心魔');
    if(p.mind?.sealed)return '已结轮回印 · '+w.mindStep(p).name+' · 元神 '+p.mind.points;
    if(q)return affiliation(p)+' · '+(j?.scheme||j?.social)+' · '+q.name;
    if(p.beast)return ranks[p.rank]+'妖兽'+(p.molt?' · 化形劫 '+p.molt+'/28':'');
    if(d?.army)return w.nation(w.village(p.home))+' · '+affiliation(p);
    const a=d?.trip?w.tripTarget(p):d?.to?w.sect(d.to):d?.market?w.village(d.market):j?w.jobTarget(p):null;
    return (affiliation(p)||'散修')+(j?.aboard?' · 随商船远行':a?' · '+(a.name||'灵脉'):(p.home?' · '+(occupations[p.trade]||'村民'):' · '+ranks[p.rank]))
  }
  function setText(node,text){if(node.textContent!==text)node.textContent=text}
  function stop(restore=false){
    if(!owner)return;
    queuedHighlight=stormShot=null;stormRest=0;locked=cut=lastStory=change=null;seenStories.clear();
    wayfinder.clear();
    if(restore&&owner===w&&previous){cx=previous.cx;cy=previous.cy;scale=previous.scale}
    subject=null;owner=null;previous=null;petition=null;thread=false;leg=0;seat.hidden=true;toggle.setAttribute('aria-pressed','false');
    document.body.classList.remove('watching')
  }
  function next(manual=false){
    if(!owner)return;
    queuedHighlight=stormShot=null;locked=cut=change=null;
    if(manual)lastStory=null;
    if(!manual&&!group&&storyRun<3&&playNews())return;
    storyRun=0;
    const candidates=[];
    for(const p of w.people.concat(w.ecology.creatures)){
      if(p.hp<=0||p.ascended||p.age<5&&!p.beast)continue;
      const [area,weight]=scene(p);
      if(group&&group!==area)continue;
      let score=weight;
      const seen=recent.indexOf(p.uid);
      if(p===subject)score-=200;
      if(seen>=0)score-=Math.max(12,90-seen*9);
      if(subject&&dist(p,subject)<12)score-=18;
      if(p.soul===w.pinned)score+=5;
      candidates.push({p,score})
    }
    if(!candidates.length){
      if(group&&manual){group=(group+1)%groups.length;return next(true)}
      if(group){group=0;return next()}
      stop(true);note('此界暂无生灵');return
    }
    candidates.sort((a,b)=>b.score-a.score||a.p.uid-b.p.uid);
    const nextActor=candidates[0].p;
    petition=null;thread=!manual&&!group&&!!activity(nextActor)&&candidates[0].score>=75;
    leg=0;lastStory=null;
    const justArrived=nextActor.species&&nextActor.shaped===w.year&&w.saga.news.find(e=>
      e.kind==='化形'&&!seenStories.has(e.id)&&sagaSame(e.actors[0],nextActor));
    take(nextActor,justArrived)
  }
  // The canvas fills the window. Aim at the centre of the playable rectangle
  // even when Toy reserves more space on just one side.
  function aim(point,amount=1){
    const r=mapLife.hudRect();
    cx+=(point.x+(width-r.left-r.right)/(2*scale)-cx)*amount;
    cy+=(point.y+(height-r.top-r.bottom)/(2*scale)-cy)*amount
  }
  function take(p,arrival){
    wayfinder.clear();
    subject=p;queuedHighlight=null;observed=arrival?arrival.id-1:w.saga.seq;change=null;
    recent.unshift(subject.uid);if(recent.length>10)recent.pop();
    elapsed=0;endAt=0;lastTick=-1;job=activity(subject);
    if(thread)rememberCargo(p,job);
    lastLife=subject.life?.[0];lastNews=w.lifeLog?.[0];aim(subject);
    seat.classList.remove('resolved');
    setText(category,(thread?leg?'后续':'追看':groups[group])+' ↻');
    seat.animate([{opacity:.6},{opacity:1}],{duration:160});
    update(0)
  }
  // Keep each shot long enough to read. Only the camera follows events; it never changes a decision.
  function playNews(){
    const rows=w.saga.news.filter(e=>!seenStories.has(e.id)&&e.tick>=airTick&&w.year-e.year<=(e.star?8:5)&&
      (e.kind!=='化形劫'||w.livingRef(e.actors[0])?.shaping)&&
      (Number.isFinite(e.x)||e.actors.some(a=>w.livingRef(a))));
    const same=e=>lastStory&&e.id>lastStory.id&&
      (lastStory.id===e.cause||e.actors.some(a=>lastStory.actors.some(b=>sagaSame(a,b))));
    const score=e=>sagaView.priority(e)+(same(e)?8:0)+(e.kind==='化形劫'?5:0)-(w.year-e.year)*.6;
    const best=rows.sort((a,b)=>score(b)-score(a)||b.id-a.id)[0];
    if(!best)return false;
    if(seenStories.size>150)for(const id of seenStories)if(id<w.saga.seq-100)seenStories.delete(id);
    seenStories.add(best.id);
    for(const e of rows)if(e.kind===best.kind&&e.year===best.year&&!e.star&&e.level!==2)seenStories.add(e.id);
    lastStory=best;airTick=best.tick;storyRun++;
    // Let the viewer see the battlefield before the camera finds a living heir.
    const p=best.fall||['灭宗','围城','国战'].includes(best.kind)?null:w.taleSuccessor(best);
    petition=null;thread=false;leg=0;
    if(p)take(p);else{subject=null;wayfinder.clear();elapsed=0}
    sceneEvent(best,p);return true
  }
  function sceneEvent(e,p){
    cut=e;cutUntil=elapsed+(e.kind==='神通'?3.35:e.level===2?5:4);
    if(onTheWay(p))wayfinder.update(p);
    else wayfinder.clear();
    seat.classList.add('resolved');
    setText(category,locked?'随行 ↻':groups[group]+' ↻');
    const kind=p&&e.kind==='陨落'&&e.victim&&!sagaSame(e.victim,p)?(sagaSame(e.actors[0],p)?'斩敌':'结仇'):e.kind;
    setText(title,(width<=360&&p?'':e.year+'年 · ')+kind+(p?' · '+p.name:''));
    setText(subtitle,e.msg);
    seat.title=e.msg;
    if(!p)aim(e)
  }
  function followShot(p,dt){
    if(!p)return;
    if(wayfinder.update(onTheWay(p)?p:null))return;
    aim(p,1-Math.exp(-dt*10))
  }
  function start(from,follow=false,resume=false){
    if(!assist.canObserve)return assist.run('自动观世',()=>start(from,follow,resume));
    if(!w.people.length&&!w.ecology.creatures.length){note('此界暂无生灵');return}
    if(from&&w.person(from.uid)!==from){note('当事人已离场');return}
    if(resume)paused=false;
    select(0);petition=null;previous={cx,cy,scale};owner=w;group=0;recent.length=0;
    seat.hidden=false;toggle.setAttribute('aria-pressed','true');document.body.classList.add('watching');
    scale=width<620?7.4:8.6;
    observed=w.saga.seq;cut=locked=lastStory=null;storyRun=0;airTick=-1;seenStories.clear();
    if(from){
      thread=true;leg=0;if(follow)locked=sagaRef(from);
      take(from);if(follow)setText(category,'随行 ↻')
    }
    else next()
  }
  // Get there while the circle is still charging. Keep the actual place in
  // frame through the strike, even if the caster starts walking again.
  function stormCamera(dt){
    if(!stormShot&&(!group||group===4)&&(clock>=stormRest||locked&&subject?.conjure)){
      const p=subject?.conjure?subject:!locked&&!change&&(!cut||elapsed>1.7)&&
        w.people.find(p=>p.conjure&&p.conjure.at>=w.time-2);
      if(p&&p.conjure&&!p.wildForm){
        wayfinder.clear();queuedHighlight=null;
        stormShot={p,a:p.conjure,until:clock+1.9};
        stormRest=clock+6;
        if(p!==subject){cut=null;thread=false;leg=0;take(p)}
      }
    }
    if(!stormShot)return false;
    const {p,a,until}=stormShot;
    if(!w.livingRef(p)||clock>=until&&p.conjure!==a){stormShot=null;lastTick=-1;return false}
    const item=p.lastStorm?.year&&w.taleById(p.lastStorm.tale);
    if(p.conjure!==a&&(!item||item.tick!==a.land)){stormShot=null;return false}
    if(p.conjure===a){
      setText(title,w.realm(p)+p.name+' · 蓄势');
      setText(subtitle,fieldArts[a.art].name+'即将落下，阵内敌人可逃离');
      seat.title=subtitle.textContent
    }else if(cut!==item){
      seenStories.add(item.id);sceneEvent(item,p);
      airTick=item.tick;observed=w.saga.seq;lastStory=item
    }
    aim({x:(p.x+a.x)*.5,y:(p.y+a.y)*.5},dt?1-Math.exp(-dt*10):1);
    return true
  }
  function update(dt){
    if(!owner)return;
    if(!assist.canObserve||owner!==w||mode||tool){stop();return}
    if(!paused)elapsed+=dt;
    if(stormCamera(dt))return;
    const p=subject;
    // A wild form can change name, profession and allegiance in one tick.
    // Show the outcome on this shot, then stay for its first task as a human.
    if(p?.species&&observed!==w.saga.seq){
      const outcome=w.saga.news.find(e=>e.id>observed&&(e.kind==='化形'||e.kind==='灵散')&&sagaSame(e.actors[0],p));
      if(outcome){
        change=lastStory=outcome;seenStories.add(outcome.id);
        observed=w.saga.seq;airTick=outcome.tick;cut=null;elapsed=endAt=0;lastTick=-1;
        seat.classList.add('resolved');
        setText(title,p.name+' · '+outcome.kind);setText(subtitle,outcome.msg);seat.title=outcome.msg
      }else if(!locked)observed=w.saga.seq
    }
    if(change){
      if(elapsed<3){followShot(p,dt);return}
      const lost=change.kind==='灵散';change=null;seat.classList.remove('resolved');
      if(lost){next();return}
    }
    if(locked&&observed!==w.saga.seq){
      const rows=w.saga.news.filter(e=>e.id>observed&&e.actors.some(r=>sagaSame(r,locked)));
      const e=rows.find(e=>sagaSame(e.fall,locked))||rows.sort((a,b)=>sagaView.priority(b)-sagaView.priority(a))[0];
      observed=w.saga.seq;
      if(e){
        const fell=sagaSame(e.fall,locked),urgent=['独闯山门','千里寻仇','追夺至宝','寻山立派'].includes(e.kind);
        if(fell||!cut||elapsed>=cutUntil||urgent&&cut.kind==='破境'){
          queuedHighlight=null;sceneEvent(e,p)
        }else if(e.level===2&&(!queuedHighlight||sagaView.priority(e)>=sagaView.priority(queuedHighlight))){
          // A pursuit often starts one year after a massacre, while the
          // viewer is still reading the strike. Retain its actual cause.
          queuedHighlight=e
        }
      }
    }
    if(locked&&queuedHighlight&&(!cut||elapsed>=cutUntil)){
      const e=queuedHighlight;queuedHighlight=null;
      if(w.year-e.year<12)sceneEvent(e,p)
    }
    if(cut){
      if(elapsed<cutUntil){
        followShot(p,dt);
        return
      }
      if(!locked){
        if(cut.fall){
          const heir=w.taleHeir(cut.fall);
          if(heir){
            const old=cut;cut=null;take(heir.p);
            sceneEvent({year:w.year,kind:'后续',msg:old.fall.name+'陨落，转看'+heir.role+heir.p.name},heir.p);
            return
          }
        }
        // Hold the first walk until arrival. The journey, including detours, runs on real ticks.
        if(p&&w.livingRef(p)&&p.job?.journeyVein!=null&&!p.job.arrived&&elapsed<9){
          setText(title,p.name+' · '+p.action);setText(subtitle,caption(p));
          followShot(p,dt);
          return
        }
        if(cut.kind==='抵达'&&p&&w.livingRef(p)&&!p.team&&p.rank<=2&&elapsed<8&&!w.springs[cut.to]?.owner){
          setText(title,p.name+' · '+p.action);
          setText(subtitle,p.rank===2?'已入筑基，寻找开山之地':w.realm(p)+' → '+ranks[p.rank+1]+' · 修为 '+Math.floor(p.xp)+' / '+w.need(p));
          followShot(p,dt);
          return
        }
        next();return
      }
      cut=null;lastTick=-1;seat.classList.remove('resolved')
    }
    if(locked){
      if(!w.livingRef(locked)){
        const loss=w.starOf(locked)?.fall||w.saga.news.find(e=>sagaSame(e.fall,locked))?.fall||
          {...locked,killer:p.fellTo,item:p.lostRelic||p.item};
        const heir=w.taleHeir(loss),q=heir?.p;
        if(!q){next();return}
        const old=locked;locked=sagaRef(q);take(q);
        sceneEvent({year:w.year,kind:'后续',msg:old.name+'离世，跟随'+heir.role+q.name},q);return
      }
      if(lastTick!==w.time){
        lastTick=w.time;
        setText(title,p.name+' · '+p.action);
        setText(subtitle,p.wildForm?caption(p):w.realm(p)+' · '+Math.ceil(p.hp)+'气血 · '+(p.job?.journeyVein!=null||p.job?.quest||spellView.trace(p)?.branch?caption(p):p.life?.[0]?.msg||caption(p)));
        seat.title=title.textContent+'　'+subtitle.textContent
      }
      followShot(p,dt);return
    }
    if(thread&&leg<6&&lastTick!==w.time&&(job?.letter||endAt&&job?.petition)){
      const nextJob=job.letter?bearer(p,job.caught):successor(p,job);
      if(nextJob&&activity(nextJob)!==job){leg++;take(nextJob);return}
      if(endAt)lastTick=w.time
    }
    if(thread&&leg<6&&job?.receipt&&w.time<=job.receipt.at+48&&lastTick!==w.time){
      const other=successor(p,job);
      if(other){leg++;take(other);return}
      if(!endAt){
        lastTick=w.time;
        const r=job.receipt;
        setText(title,p.name+' · 特产入库');
        setText(subtitle,r.goods+'抵达'+w.village(r.destination).name+' · 静候接货');
        seat.classList.add('resolved');seat.title=title.textContent+'　'+subtitle.textContent;
        endAt=elapsed+3.6
      }
      lastTick=w.time
    }
    if(lastTick!==w.time&&!endAt){
      lastTick=w.time;
      const live=w.person(p.uid)===p,current=activity(p);
      const done=!live||job&&job!==current;
      let act=live?p.action:p.ascended?'渡劫飞升':'陨落',detail;
      if(done){
        if(thread&&leg<6){
          const other=successor(p,job);
          if(other&&(other!==p||activity(other)!==job)){leg++;take(other);return}
        }
        // At high speed several ticks can happen between paints. Keep the actual outcome
        // even if the same person starts a different task on the very next tick.
        let news;
        for(const e of w.lifeLog||[]){
          if(e===lastNews)break;
          if(e.id===p.uid){news=e;break}
        }
        if(job?.kilnResult)news=job.kilnResult;
        const last=p.life?.[0];
        detail=news?.msg||(last&&last!==lastLife?last.msg:'');
        if(detail){
          if(live)act=news?.kind||job?.social||job?.trip||act;
          seat.classList.add('resolved')
        }
        endAt=Math.max(2.2,elapsed+(detail?2.7:1.1))
      }else{
        job=current;if(thread)rememberCargo(p,job);lastNews=w.lifeLog?.[0];lastLife=p.life?.[0]
      }
      const titleText=p.name+' · '+act;
      setText(title,titleText);
      setText(subtitle,detail||(live?caption(p):'这一段行迹已结束'));
      seat.title=titleText+'　'+subtitle.textContent
    }
    if(elapsed>=(endAt||(thread&&job?20:9))){
      const other=thread&&leg<6&&endAt&&successor(p,job,true);
      if(other&&(other!==p||activity(other)!==job)){
        leg++;take(other);return
      }
      next();return
    }
    if(wayfinder.update(endAt?null:p))return;
    aim(p,1-Math.exp(-dt*12))
  }
  function halo(t){
    if(!subject||owner!==w)return;
    wayfinder.draw(t,true);
    const a=residentPose(subject),x=X(a.x),y=Y(a.y)+1;
    g.save();g.lineWidth=2;g.strokeStyle='#ffe293';g.setLineDash([10,4]);g.lineDashOffset=-t*7;
    g.beginPath();g.ellipse(x,y,Math.max(11,scale*3.2),Math.max(5,scale*1.05),0,0,Math.PI*2);g.stroke();g.restore()
  }
  toggle.onclick=()=>owner?stop(true):start(mode==='person'?focus:null);
  $('#watchExit').onclick=()=>stop(true);
  $('#watchNext').onclick=()=>next(true);
  category.onclick=()=>{group=(group+1)%groups.length;next(true)};
  $('#watchSubject').onclick=()=>{
    if(change){sagaView.eventPage(change);return}
    if(cut&&cut.id){sagaView.eventPage(cut);return}
    const p=subject;if(!p||w.person(p.uid)!==p)return;
    stop();center(p);inspect(p);following=assist.canObserve;details()
  };
  return {stop,start,update,halo,get subject(){return subject},get active(){return !!owner},get location(){return !subject?cut:null},
    get tracing(){return endAt||cut&&subject?.job?.journeyVein==null?null:subject},
    get needsStep(){return !!subject&&!cut&&(!endAt||thread&&leg<6&&!!(job?.receipt||job?.petition))}}
})();
window.sceneWatch=watcher;
if(firstPioneers)window.addEventListener('load',()=>{
  if(firstPioneers&&assist.canObserve&&!mode&&!tool&&!readError&&!watcher.active)watcher.start()
},{once:true});

;
'use strict';
window.clashView=(()=>{
  const trigger=$('#provoke'),deck=$('#clashDeck');
  const colors=['#69edeb','#ffab74'];
  let owner=null,first=null,picking=false,live=null,lastStep=-1,shot='',manual=false,fitNeeded=false;
  let seenContact=false,seenGoal=false;
  const name=id=>w.sect(id)?.name||'旧址';
  let countries=false;
  const selectable=s=>!w.kingdoms?!s.ruin:countries?
    !!s.folk&&!!s.kingdom&&(s.kingdom===s.id?!s.ruin:!first||s.kingdom===first.id):!s.folk&&!s.ruin;
  const standing=()=>w.sects.filter(selectable);
  const national=c=>c.kind==='国战'||!c.kind&&w.kingdoms&&w.sect(c.a)?.folk&&w.sect(c.b)?.folk;
  const warType=c=>c.uprising?'叛乱':national(c)?'国战':'宗战';
  const sideName=(c,i)=>c.sides[i].name||name(c.sides[i].team);
  const again=c=>begin(null,!!national(c));
  const text=(sel,label)=>{const el=$(sel);if(el.textContent!==label)el.textContent=label};
  function stop(){
    if(!owner)return;
    owner=first=live=null;picking=false;shot='';manual=fitNeeded=false;
    deck.hidden=true;deck.replaceChildren();document.body.classList.remove('clashing');
    trigger.setAttribute('aria-pressed','false')
  }
  function enter(){
    select(0);$('#tip').hidden=true;
    owner=w;deck.hidden=false;document.body.classList.add('clashing');
    trigger.setAttribute('aria-pressed','true')
  }
  // The view frames places, never a tracking camera on a participant.
  function fit(points,ceiling){
    if(!points.length)return;
    const xs=points.map(a=>a.x),ys=points.map(a=>a.y);
    const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),d=Math.max(...ys);
    const safe=mapLife.hudRect();
    const x1=safe.left+(safe.width<460?40:68),x2=safe.right-(safe.width<460?66:86);
    const top=safe.top+(safe.height<510?88:133);
    const bottom=deck.getBoundingClientRect().top-22;
    scale=Math.min(ceiling,(x2-x1)/Math.max(1,r-l),Math.max(65,bottom-top)/Math.max(1,d-u));
    cx=(l+r)/2+(width-x1-x2)/(2*scale);
    cy=(u+d)/2+(height-top-bottom)/(2*scale)
  }
  function begin(s=null,politics=!!w.kingdoms&&(!s||!!s.folk)){
    if(s&&w.sect(s.id)!==s)return;
    if(w.kingdoms&&s?.folk&&s.kingdom!==s.id)return rebellion(s);
    if(s?.ruin)return;
    if(!w.kingdoms&&w.sects.filter(t=>!t.ruin).length<2){
      show('needSect','挑拨宗门');
      info('<p>需要两座山门。用「宗门」在陆地空旷处开宗，门人会从各地赶来。</p>');
      btn('去放置宗门',()=>select(4),'primary');
      if(w.clashes?.length)btn('最近战局',archive);return
    }
    enter();picking=true;first=s;countries=!!w.kingdoms&&politics;
    chooseTray();frameChoices()
  }
  function frameChoices(){
    const list=standing();
    if(list.length>1)fit(list,6);
    else if(list.length)center(list[0]);
    else fit(w.capitals(),5);
    plaques=[]
  }
  function chooseTray(){
    const list=standing(),rows=countries?w.kingdomReport():[];
    const tabs=w.kingdoms?'<button id="warCountries" aria-pressed="'+countries+'">国家与属府</button>'+
      '<button id="warSects" aria-pressed="'+!countries+'">宗门</button>':'';
    const hint=countries?(rows.length<2&&!w.kingdoms.winner?'等待遗众复国，可切到宗门挑起宗战':
      first?first.name+' · 选敌国或策反本国属府':rows.length===1?'天下一统 · 点属府挑起叛乱':
      '点两国开战，点属府挑起叛乱'):list.length<2?'需两座山门，先在空地开宗':
      first?first.name+' · 选对手':w.kingdoms?'点两座山门，同国也可交战':'挑拨 · 点两座山门';
    const scroll=$('#warList')?.scrollLeft||0;
    deck.innerHTML='<div class="warHeading">'+(tabs||'<b>'+hint+'</b>')+
      (w.clashes?.length?'<button id="warRecent">最近战局</button>':'')+
      '<button id="warExit" aria-label="取消选择">×</button></div>'+
      (tabs?'<div id="warHint">'+hint+'</div>':'')+'<div id="warList"></div>';
    $('#warExit').onclick=stop;
    if($('#warRecent'))$('#warRecent').onclick=archive;
    if(tabs){
      $('#warCountries').onclick=()=>begin(null,true);
      $('#warSects').onclick=()=>begin(null,false)
    }
    const provinces=countries?list.map(s=>w.provinceStatus(s)).filter(Boolean)
      .sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||Number(!!a.s.ruin)-Number(!!b.s.ruin)):[];
    const targets=countries?[...rows.map(r=>r.s),...provinces.map(p=>p.s)]:list;
    for(const s of targets){
      const b=document.createElement('button'),province=provinces.find(p=>p.s===s);
      b.dataset.gate=s.id;b.setAttribute('aria-pressed',String(first===s));b.style.setProperty('--team',s.color);
      let label;
      if(province){
        b.dataset.province=s.id;
        b.classList.toggle('rebelReady',!province.reason);
        label=s.ruin?'待重建':province.reason?'看条件':'可起兵';
        b.title='隶属'+province.crown.name+' · '+(province.reason||'挑起叛乱')
      }else{
        const n=countries?rows.find(r=>r.s===s).count:w.people.filter(p=>p.team===s.id).length;
        label=s===first?'已选':first?w.relation(first.id,s.id):n+' 人'
      }
      b.innerHTML='<b>'+s.name+'</b><small>'+label+'</small>';
      b.onclick=()=>pick(s);$('#warList').appendChild(b)
    }
    if(!countries&&(w.kingdoms||list.length<2)){
      const add=document.createElement('button');add.id='warFound';add.textContent='去开宗';
      add.onclick=()=>select(4);$('#warList').appendChild(add)
    }
    $('#warList').scrollLeft=scroll
  }
  function pick(s){
    if(!s||!selectable(s))return;
    if(countries&&s.kingdom!==s.id)return rebellion(s);
    if(!first||first===s){first=s===first?null:s;chooseTray();return}
    plan(first,s)
  }
  function tap(x,y){
    if(!picking)return false;
    const mark=plaques.find(q=>selectable(q.s)&&Math.abs(q.x-x)<=q.w/2+4&&Math.abs(q.y-y)<18);
    const nearby=standing().map(s=>[s,Math.hypot(x-X(s.x),y-Y(s.y)+scale*3)])
      .sort((a,b)=>a[1]-b[1])[0];
    if(mark)pick(mark.s);
    else if(nearby?.[1]<Math.max(30,scale*9))pick(nearby[0]);
    else note(countries?'点国名选对手，点属府看起兵条件':'点山门、宗名或下方的旗号');return true
  }
  function rebellion(s){
    const data=w.rebellionPlan(s);
    if(!data){begin();note('属府已易主，请重新选择');return}
    const {leader,crown,locals,fighters,reason}=data;
    show('rebellion','挑起叛乱');
    info('<div id="rebelPlan"><div class="rebelHead"><canvas width="76" height="70"></canvas><div>'+
      '<small>'+crown.name+' · '+(s.ruin?'故地':'属府')+'</small><h3>'+s.name+(s.ruin?'遗址':'')+'</h3>'+
      '<span>府主 '+(leader?leader.name+' · '+ranks[leader.rank]:'待选')+'</span></div></div>'+
      '<div class="rebelForces"><span>府民 <b>'+locals+'</b> 人</span><span>成年修士 <b>'+fighters+'</b> 人</span></div>'+
      (reason?'<p class="warWarn">'+reason+'。</p>':
      '<div class="rebelShare"><div><b>新国人口 '+data.population+' 人</b><span>占主国 '+data.share+'%</span></div>'+
      '<progress value="'+data.share+'" max="100"></progress><small>其中 '+data.followers+' 人从朝廷来投 · 新得 '+data.veins+' 处灵脉</small></div>')+
      '</div>');
    const portrait=$('#rebelPlan canvas');
    if(leader){
      const ctx=portrait.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.scale(3,3);
      figure(ctx,{...leader,job:null},12.5,21,w.tribeOf({race:s.folk}).color,0)
    }else portrait.hidden=true;
    info('<p class="warWarn">'+(reason?'起兵需筑基及以上府主，府民至少 8 人，其中成年修士至少 3 人。':
      '府主将'+(s.oldName?'恢复'+s.oldName:'另立国号')+'，立即与'+crown.name+'开战。'+(w.kingdoms.winner?'本次一统结束，重新竞猜胜负。':'现有战局继续。'))+'</p>');
    const launch=btn('举兵自立 · 进攻'+crown.name,()=>{
      const c=w.inciteRebellion(s,crown,leader);
      if(!c){begin();note('局势已变化，请重新查看属府');return}
      save(true);watch(c,true)
    },'danger');
    launch.id='inciteRebellion';launch.disabled=!!reason;
    btn('返回国家与属府',()=>begin()).id='chooseAgain'
  }
  function archive(){
    show('clashArchive','最近战局');
    for(const c of w.clashes)btn(warType(c)+' · '+sideName(c,0)+' 对 '+sideName(c,1)+'<small>'+(c.result||c.stage)+'</small>',()=>c.end?report(c):watch(c),'row');
    btn(w.kingdoms?'返回挑拨':'挑拨两宗',()=>begin(),'primary')
  }
  function plan(a,b,chosen=[]){
    if(w.kingdoms&&a.folk&&b.folk&&a.kingdom===b.kingdom){
      if(a.kingdom===a.id)return rebellion(b);
      if(b.kingdom===b.id)return rebellion(a)
    }
    const data=w.clashPlan(a,b,chosen);
    if(!data){note('请选两个独立国家或两个宗门');return}
    const {sides,reason,signed,active,relation,canDeclare,kind,borderOnly}=data;
    const ongoing=active&&!active.end;
    const war=kind==='国战',internal=w.kingdoms&&!war&&a.kingdom&&a.kingdom===b.kingdom;
    const census=war?w.kingdomReport():[];
    show('clashPlan',war?'两国对阵':internal?'宗门内斗':'两宗对阵');
    const picks=sides.map(d=>d.hero?.uid||0);
    info('<div class="pairBanner"><span>'+(internal?name(a.kingdom)+'境内 · ':'')+(borderOnly?'争脉中 · 约定不攻都城':relation)+'</span><span>点头像换将</span></div><div id="warMatch"></div>');
    for(const [i,d] of sides.entries()){
      const card=document.createElement('div'),p=d.hero,ready=d.ready.includes(p);
      card.className='warSide';card.style.setProperty('--army',colors[i]);
      const counts=war?'人口 '+census.find(r=>r.s===d.s).count+' · 城防 ':'门人 '+d.n+' · 守山 ';
      card.innerHTML='<h3>'+d.s.name+'</h3><small>'+counts+Math.ceil(d.s.fort)+'</small>';
      if(p){
        const hero=document.createElement('button');
        hero.dataset.general=i;hero.className='warHero';
        hero.innerHTML='<canvas width="76" height="70"></canvas><b>'+p.name+(d.pool.length>1?' ›':'')+'</b>'+
          '<small>'+ranks[p.rank]+' · '+p.root+'灵根</small><small>气血 '+Math.ceil(p.hp)+' · '+p.wins+' 胜</small>';
        hero.onclick=()=>{
          show('chooseLeader',d.s.name+' · 点将');
          btn('返回对阵',()=>plan(a,b,picks));
          for(const h of [...d.ready,...d.pool.filter(q=>!d.ready.includes(q))]){
            const ready=d.ready.includes(h);
            const label=h.name+(war?' · '+name(h.team):'')+' · '+ranks[h.rank]+'<small>'+h.root+'灵根 · '+Math.ceil(h.hp)+' 血 · '+(ready?'可领兵':w.kingdoms?'暂不可出征':'仅切磋')+'</small>';
            const el=btn(label,()=>{picks[i]=h.uid;plan(a,b,picks)},'row');
            el.dataset.fighter=h.uid;el.disabled=!!w.kingdoms&&!ready
          }
        };
        card.appendChild(hero);
        const ctx=hero.querySelector('canvas').getContext('2d');
        ctx.imageSmoothingEnabled=false;ctx.scale(3,3);
        figure(ctx,{...p,left:i===1,job:null},12.5,21,d.s.color,0);
        const arts=w.castableArts(p).map(x=>w.artName(x.kind));
        card.insertAdjacentHTML('beforeend','<small>'+(arts.slice(0,2).join(' · ')||'近身斗法')+'</small>'+
          '<strong>'+(ready?'先锋 '+d.team.length+' 人':w.kingdoms?'暂不可出征':'仅可切磋')+'</strong>')
      }else card.insertAdjacentHTML('beforeend','<p>暂无出战修士</p>');
      $('#warMatch').appendChild(card)
    }
    const civil=w.kingdoms&&w.civilWar(a,b);
    const risk=borderOnly?'升级后允许攻城。'+(civil?'同族只能兼并，仙帝不参战。':'受袭方将号召同族驰援。'):
      war?(civil?'同族内战，仙帝不参战。战败国归为属府，保留国号与故土。':'全国各宗可出征，受袭方同族联合抗敌。失国者可复国。'):
      civil?'同族争斗，战败服输赔偿，保留山门与传承。':'宗门独立交锋，不会引发两国宣战。';
    info('<p class="warWarn">'+(ongoing?'双方正在交锋，返回地图查看战况。':reason||
      (signed?'将解除贡约。':relation==='结盟'?'将撕毁盟约。':'')+risk)+'</p>');
    let action='挑起'+kind;
    if(ongoing)action='查看当前战场';
    else if(borderOnly)action=canDeclare?'升级为国战 · 等候征召':'升级为国战';
    else if(canDeclare)action=signed||relation==='结盟'?'毁约宣战 · 等候征召':'只宣战 · 等候征召';
    else if(relation==='交战')action='双方出阵';
    else if(signed)action='毁约开战';
    else if(relation==='结盟')action='挑拨反目 · 开战';
    const battle=btn(action,()=>{
      if(ongoing)return watch(active);
      const c=w.provoke(a,b,picks,canDeclare);
      if(!c){plan(a,b);return}
      save(true);tone(252);watch(c,true)
    },'danger');
    battle.id='startWar';battle.disabled=!!reason&&!ongoing&&!canDeclare;
    if(!w.kingdoms)btn('两人切磋 · 不伤真身',()=>{
      const bout=w.duel(sides[0].hero,sides[1].hero);
      if(bout)duelView.open(bout,()=>plan(a,b,picks),'返回两宗对阵')
    }).id='trialFight';
    if($('#trialFight'))$('#trialFight').disabled=!picks.every(Boolean);
    btn(war?'重选国家与属府':'重选宗门',()=>begin(null,war)).id='chooseAgain'
  }
  function sideLabel(c,i){
    const d=c.sides[i],t=w.sect(d.team),party=w.clashFighters(c,d);
    const fighting=c.stage==='赴战'||c.stage==='交锋';
    const n=fighting?party.length:c.remaining?.[i]??w.people.filter(p=>national(c)?w.countryOf(p)===d.team:p.team===d.team).length;
    const fort=c.gates?.[i]??t.fort;
    return {label:sideName(c,i)+' · '+(fighting?'在阵 ':national(c)?'驻军 ':'门人 ')+n,detail:'击退 '+c.sides[1-i].fallen+(national(c)?'　城防 ':'　守山 ')+Math.ceil(fort),
      ratio:fighting?party.reduce((s,p)=>s+p.hp,0)/d.ids.length:fort}
  }
  function watch(c,launch=false){
    enter();live=c;lastStep=-1;
    deck.innerHTML='<div id="warLine">'+c.sides.map((d,i)=>'<button data-army="'+i+'" style="--army:'+colors[i]+'"><b></b><span><i></i></span><small></small></button>').join('')+
      '<button id="warLens" aria-label="切换战场远近"></button></div>'+
      '<div class="warFoot"><button id="warNews"></button><button id="warLog">战报</button><button id="warExit" aria-label="退出战场视图">×</button></div>';
    $('#warLog').onclick=()=>report(c);$('#warExit').onclick=stop;
    $('#warLens').onclick=()=>camera(shot==='field'?'wide':'field');
    $('#warNews').onclick=()=>c.end?report(c):camera('field');
    for(const [i,d] of c.sides.entries())$('[data-army="'+i+'"]').onclick=()=>{
      const p=w.clashFighters(c,d)[0]||w.sect(d.team);
      manual=true;fit([p],9);shot='field'
    };
    seenContact=!!c.contact;seenGoal=!!c.goal;
    if(launch){paused=false;dtSum=0;prev=performance.now()}
    camera(c.goal?'march':c.contact?'field':'wide');update();refresh()
  }
  function camera(view){
    const c=live;if(!c)return;
    shot=view;manual=false;
    if(view==='wide')fit([w.sect(c.a),w.sect(c.b),c,...c.sides.flatMap(d=>w.clashFighters(c,d))],6);
    else if(view==='march'&&c.goal)fit([c.goal,...w.clashFighters(c,c.sides.find(d=>d.team===c.fieldWin))],7);
    else {
      const at=c.goal&&(!c.last||w.time-c.last.at>=12)?c.goal:c.last||c;
      fit([{x:at.x,y:at.y-2.5}],Math.min(11,width/34,(height-148)/32))
    }
  }
  function eventLine(e){return e.name+(e.art?'使出'+e.art:'')+e.verb+e.target+(e.verb==='击中'?' −'+e.damage:'')}
  function headline(c){
    if(c.end){
      const star=c.sides.reduce((a,b)=>a.peak>=b.peak?a:b);
      return star.peak?star.star+'打出最高一击 · '+star.peak+' 伤害':'查看双方战报'
    }
    if(c.goal&&w.time-c.fieldAt<12)return name(c.fieldWin)+'拿下首战 · 进攻'+c.goal.name;
    if(c.last&&w.time-c.last.at<15)return eventLine(c.last);
    if(c.goal)return name(c.fieldWin)+'胜出 · 进攻'+c.goal.name;
    if(c.fieldWin)return name(c.fieldWin)+'赢下首战 · '+warType(c)+'继续';
    if(c.stage==='赴战')return c.sides.map(d=>d.captain).join(' 对 ')+' · 赴战';
    if(!c.contact&&!c.sides[0].ids.length)return '已宣战 · 等候征召';
    return c.stage==='交锋'?warType(c)+'交锋 · 点此定位':warType(c)+'仍在继续'
  }
  function update(){
    if(!owner)return;
    if(owner!==w){stop();return}
    if(fitNeeded){fitNeeded=false;if(live)camera(shot);else frameChoices()}
    const c=live;
    if(!c)return;
    if(lastStep===w.time||c.end&&$('#warFinish'))return;
    lastStep=w.time;
    if(c.contact&&!seenContact){
      seenContact=true;if(!manual&&!c.end)camera('field')
    }
    if(c.goal&&!seenGoal){
      seenGoal=true;if(!manual&&!c.end)camera('march')
    }
    for(let i=0;i<2;i++){
      const v=sideLabel(c,i),sel='[data-army="'+i+'"] ';
      text(sel+'b',v.label);text(sel+'small',v.detail);
      $(sel+'i').style.width=Math.max(0,Math.min(100,v.ratio))+'%'
    }
    if(c.end){
      const ribbon=document.createElement('div');ribbon.id='warFinish';
      ribbon.innerHTML='<div><b>'+c.result+'</b><small>'+(c.fieldWin?'首战由'+name(c.fieldWin)+'取胜':c.contact?'双方交锋后收兵':'先锋未交手')+'</small></div><button>再次挑拨 ›</button>';
      ribbon.querySelector('button').onclick=()=>again(c);deck.prepend(ribbon);
      if(!manual)camera('wide')
    }
    text('#warLens',c.stage);text('#warNews',headline(c));
    $('#warLog').classList.toggle('won',!!c.end);
  }
  function report(c){
    show('clashReport',c.uprising?'叛乱战报':national(c)?'两国战报':'两宗战报');
    if(c.uprising&&w.taleById(c.uprising))info('<p class="warWarn">'+w.taleById(c.uprising).msg+'</p>');
    info('<div class="era"><small>灵历 '+(Math.floor(c.at/16)+1)+' 年 · '+(c.result||warType(c)+'仍在继续')+'</small>'+
      '<h3>'+sideName(c,0)+' 对 '+sideName(c,1)+'</h3><p>'+(c.fieldWin?sideName(c,Number(c.b===c.fieldWin))+'拿下首战。':'')+
      (c.contact?'首击由'+c.contact.name+'打出，'+c.contact.target+'损失 '+c.contact.damage+' 气血。':'先锋尚未交手')+'</p></div>');
    for(const [i,d] of c.sides.entries()){
      const own=sideName(c,i),other=c.sides[1-i];
      info('<div class="row"><b style="color:'+colors[i]+'">'+own+' · '+d.captain+'</b><small>先锋 '+d.ids.length+' 人</small></div>'+
        '<small>击退 '+other.fallen+' 人，含生擒 '+other.taken+' 人 · 实伤 '+Math.floor(d.damage)+(d.star?' · '+d.star+'最高一击 '+d.peak:'')+'</small>')
    }
    if(c.gates)info('<p>收兵时'+(national(c)?'城防':'守山值')+'　'+c.sides.map((d,i)=>sideName(c,i)+' '+Math.ceil(c.gates[i])).join('　')+'</p>');
    if(!c.end){
      btn('返回地图看战况',()=>watch(c),'primary').id='warReturn';
      const aid=document.createElement('div');aid.className='actions';body.appendChild(aid);
      for(const d of c.sides){
        const p=w.clashFighters(c,d).find(q=>!q.blessed);
        if(!p)continue;
        const el=btn('赐福'+p.name,()=>{
          if(!w.clashFighters(c,d).includes(p))return;
          w.bless(p);save(true);watch(c);tone(740)
        });
        el.dataset.aid=p.uid;aid.appendChild(el)
      }
      const halt=btn('勒令停战',()=>{
        if(w.haltClash(c)){save(true);report(c)}
      });halt.id='haltWar'
    }
    btn('再次挑拨',()=>again(c)).id='newWar';
    if(c.events.length)info('<h3>交手瞬间</h3>');
    for(const e of c.events)info('<p>'+eventLine(e)+'</p>')
  }
  function ground(t){
    if(!owner||owner!==w)return;
    g.save();g.setTransform(dpr,0,0,dpr,0,0);
    if(picking){
      for(const s of standing()){
        const x=X(s.x),y=Y(s.y);
        g.strokeStyle=first===s?'#ffe783':s.color;g.lineWidth=first===s?4:2;
        g.beginPath();g.ellipse(x,y,Math.max(18,scale*8),Math.max(8,scale*3),0,0,Math.PI*2);g.stroke()
      }
    }else if(live&&!live.end){
      const c=live,goal=c.goal||c,x=X(goal.x),y=Y(goal.y);
      if(c.stage==='赴战'||c.goal){
        if(c.goal){
          g.strokeStyle='#f9ab46';g.lineWidth=2;
          g.beginPath();g.ellipse(x,y,scale*8,scale*4,0,0,Math.PI*2);g.stroke()
        }
        for(const [i,d] of c.sides.entries()){
          const p=w.clashFighters(c,d)[0];if(!p)continue;
          g.beginPath();g.moveTo(X(p.x),Y(p.y));g.lineTo(x,y);
          g.lineWidth=4;g.strokeStyle='#172b36af';g.stroke();
          g.setLineDash([6,5]);g.lineDashOffset=-16*t;g.strokeStyle=colors[i];g.lineWidth=2;g.stroke();g.setLineDash([])
        }
        g.fillStyle='#142d38';g.strokeStyle='#ffd583';g.lineWidth=2;
        g.beginPath();g.arc(x,y,14+Math.sin(t*4),0,Math.PI*2);g.fill();g.stroke();
        mapLife.sprite(pen(g),'blades',x-9,y-9,2)
      }
    }
    g.restore()
  }
  // Spread fighters only at close range for legibility, using the same pose
  // for the character, the tap target, projectiles and impact effects.
  function inParty(p){
    return live&&!live.end&&live.sides.some(d=>d.ids.includes(p.uid)&&(d.team===p.team||national(live)&&w.countryOf(p)===d.team))
  }
  function impact(c){
    const e=c.last;
    if(!e||w.time-e.at>=4||scale<4)return;
    const q=w.person(e.targetId)||e,p=w.person(e.uid),a=(w.time-e.at+dtSum)/4;
    const x=X(q.x),y=Y(q.y)-scale*2.7;
    g.save();g.globalAlpha=Math.min(1,2*(1-a));g.lineCap='round';
    if(p&&a<.65){
      const u=X(p.x),v=Y(p.y)-scale*2.6;
      g.beginPath();g.moveTo(u+(x-u)*a,v+(y-v)*a);
      g.quadraticCurveTo((u+x)/2,(v+y)/2-scale*2,x,y);
      g.strokeStyle=colors[e.from];g.lineWidth=5;g.stroke();
      g.strokeStyle='#ffffdd';g.lineWidth=2;g.stroke()
    }
    for(let j=0;j<6;j++){
      const theta=j*Math.PI/3+.35,dx=Math.cos(theta)*scale,dy=Math.sin(theta)*scale;
      g.beginPath();g.moveTo(x+dx*1.5*a,y+dy*1.5*a);
      g.lineTo(x+dx*(1+1.7*a),y+dy*(1+1.7*a));g.strokeStyle=j%2?'#fff9a3':'#ff9c4a';g.lineWidth=2;g.stroke()
    }
    const tx=x+(e.from?-1:1)*scale*3,ty=y-a*18,s=e.verb==='击中'?'−'+e.damage:e.verb;
    g.font='bold 17px Microsoft YaHei,sans-serif';g.textAlign='center';g.lineWidth=4;
    g.strokeStyle='#4a201d';g.strokeText(s,tx,ty);g.fillStyle='#ffdf8d';g.fillText(s,tx,ty);g.restore()
  }
  function marks(t){
    const c=live;if(!c||owner!==w||c.end)return;
    g.save();
    for(const [i,d] of c.sides.entries()){
      const party=w.clashFighters(c,d);
      for(const [pos,p] of party.entries()){
        if(pos&&scale<4)continue;
        const pt=residentPose(p),x=X(pt.x),y=Y(pt.y);
        if(x<8||x>width-8||y<45||y>height-60)continue;
        const r=Math.max(6,scale*1.8);
        g.beginPath();g.ellipse(x,y+1,r,r*.43,0,0,Math.PI*2);
        g.lineWidth=3.5;g.strokeStyle='#102332';g.stroke();
        g.lineWidth=2;g.strokeStyle=colors[i];g.stroke();
        if(scale>=3.8&&(!pos||scale>5&&c.contact)){
          const span=pos?18:30,top=y-Math.max(19,scale*(p.rank>=3?8:6))-7;
          g.fillStyle='#142227';g.fillRect(x-span/2-1,top-1,span+2,6);
          g.fillStyle=colors[i];g.fillRect(x-span/2,top,span*Math.min(1,p.hp/100),4);
          if(!pos&&x>23&&x<width-23&&top>77){
            g.font='bold 12px Microsoft YaHei,sans-serif';g.textAlign='center';g.lineWidth=3;
            g.strokeStyle='#102332';g.strokeText(p.name,x,top-9);g.fillText(p.name,x,top-9)
          }
        }
      }
    }
    impact(c);g.restore()
  }
  trigger.onclick=()=>owner?stop():begin();
  function relayout(){if(owner)fitNeeded=true}
  return {begin,plan,stop,tap,update,ground,marks,inParty,selectable,relayout,manual:()=>{manual=true},
    get picking(){return picking},get active(){return !!owner},get battle(){return live}}
})();

;
'use strict';
// Map tools share the normal HUD and the existing modal / pause lifecycle.
window.rivalView=(()=>{
  const tray=$('#rivalTray'),labels=['强者','杀神','境界','灵根','功法'],keys=['power','wins','rank','root','book'];
  const colors=['#8ef7db','#ffb080'];
  const school=p=>p.rank?w.schoolList()[w.styleOf(p)].name:p.home?'村民':'凡人';
  const fallOf=a=>w.fallen?.find(e=>e.uid===a?.uid&&e.soul===a.soul);
  const opt=(v,s)=>'<option value="'+v+'">'+s+'</option>';
  const set=(selector,v)=>{const el=$(selector);if(el&&el.textContent!==v)el.textContent=v};
  let owner,toolMode='',current,choice=null,previous,placed=[],items=[],stamp=-1,topWorld,evolveRaf=0,evolveStop=null;
  function cancelEvolve(){
    if(evolveRaf){cancelAnimationFrame(evolveRaf);evolveRaf=0}
    const fn=evolveStop;evolveStop=null;
    if(fn)fn()
  }
  function evolveYears(years,button,onDone,stopCheck){
    if(evolveRaf){cancelEvolve();stamp=-1;onDone();return}
    const runWorld=w,runMode=mode,total=years*16,startYear=w.year;
    let done=0,cancelled=false,origText=button.textContent;
    const prevPaused=paused;paused=true;
    // Actions here still refer to the roster from before the first tick.
    const controls=Array.from(body.querySelectorAll('button:enabled,input:enabled')).filter(b=>b!==button);
    for(const el of controls)el.disabled=true;
    evolveStop=()=>{
      cancelled=true;button.textContent=origText;paused=prevPaused;
      for(const el of controls)el.disabled=false
    };
    function finish(reason){
      cancelEvolve();
      if(runWorld!==w)return;
      stamp=-1;refresh();
      const elapsed=Math.max(0,w.year-startYear);
      const summary='已演化 '+elapsed+' 年'+(reason?' · '+reason:'');
      if(w.rival){onDone();note(summary+' · 生死斗已开启');return}
      if(!panel.hidden&&mode===runMode)onDone();
      note(summary)
    }
    function slice(){
      evolveRaf=0;
      if(cancelled||runWorld!==w||panel.hidden||mode!==runMode){
        cancelEvolve();return
      }
      const start=performance.now();
      let steps=0,reason='';
      while(done<total&&steps<6&&performance.now()-start<20){
        w.tick();done++;steps++;
        if(w.rival){reason='触发'+w.rival.kind;break}
        if(stopCheck&&(reason=stopCheck()))break
      }
      button.textContent='停止 · '+Math.floor(done/16)+'/'+years+' 年';
      if(reason||done>=total){finish(reason);return}
      evolveRaf=requestAnimationFrame(slice)
    }
    button.textContent='停止 · 0/'+years+' 年';
    evolveRaf=requestAnimationFrame(slice)
  }
  let followFight=false;
  const live=()=>owner===w&&toolMode==='live';
  const spectating=()=>owner===w&&(toolMode==='live'||toolMode==='result');
  function stop(){
    cancelEvolve();
    if(!owner)return;
    if(w===owner&&toolMode==='invite')paused=previous;
    owner=current=source=null;toolMode='';choice=null;placed=[];items=[];followFight=false;
    tray.hidden=true;tray.replaceChildren();document.body.classList.remove('rivalMode','rivalLive');
    refresh()
  }
  function enter(key){
    select(0);owner=w;toolMode=key;tray.hidden=false;document.body.classList.add('rivalMode')
  }
  function refresh(){
    if(owner&&owner!==w)stop();
    if(stamp===w.time&&topWorld===w)return;
    stamp=w.time;topWorld=w;
    const rows=w.leaders(),first=rows[0]?.p,star=w.favoriteActor(),hot=star&&w.challenger(rows);
    set('#topName',w.favorite&&!star&&fallOf(w.favorite)?w.favorite.name+' · 遗迹':
      hot&&w.riseOf(hot)?'黑马 · '+hot.name:star?'★ '+star.name+' · '+w.realm(star):
      first?first.name+' · '+w.realm(first):'虚位以待');
    set('#grabRival',w.rival?'观战':'生死斗')
  }
  function list(key,onPick,state={},all=false,filter=()=>true){
    const rows=w.leaders(key,all).filter(({p})=>filter(p));
    rows.forEach(({p},i)=>Object.assign(rows[i],{pos:i+1,search:[p.name,school(p),w.realm(p),w.rootName(p),w.sect(p.team)?.name,w.bookName(p.book),w.kingdoms&&p.folk&&p.folk+'族',w.kingdoms&&w.sect(w.countryOf(p))?.name,w.kingdoms&&w.lifeTags(p).join(' ')].join(' ')}));
    forgeView.listView(rows,'搜姓名、境界、流派或功法',({p,value,pos},remember)=>{
      const stat={rank:w.realm(p),wins:p.wins+' 杀',power:'战力 '+value,root:p.chaos?'混沌 · 五行全通':w.rootName(p)+' '+value+'%'};
      const button=btn('<span><b>'+pos+'　'+(p===w.favoriteActor()?'★ ':'')+p.name+'</b><small>'+school(p)+' · '+w.realm(p)+' · '+w.rootName(p)+'灵根</small>'+
        (w.kingdoms&&p.folk?'<small>'+[p.folk+'族',w.sect(w.countryOf(p))?.name,...w.lifeTags(p)].filter(Boolean).join(' · ')+'</small>':'')+'</span>'+
        '<span>'+stat[key]+'<small>'+Math.ceil(p.hp)+' 血 · '+p.wins+' 杀 ›</small></span>',
        ()=>onPick(p,remember()),'smithRow');
      button.dataset.ranked=p.uid;return button
    },state,'暂无合适人选，先用「投放」放下修士。')
  }
  function board(key='power',back=close,state={}){
    show('rivalBoard','天榜 · 灵历 '+w.year+' 年');
    const again=()=>board(key,back,state);
    btn((!platform.ranks?'本机排行榜':'玩家排行榜')+' <small>与其他世界比一比 ›</small>',()=>rankView.open(key==='wins'?'wins':'power'),'row').id='rivalRankLink';
    const rows=w.leaders(),top=rows[0],slayer=w.leaders('wins')[0],high=w.leaders('rank')[0];
    if(top)info('<div class="rivalTop"><b>天下第一　'+top.p.name+' · '+top.value+'</b><small>最高境界　'+high.p.name+' · '+w.realm(high.p)+'　'+(slayer.value?'杀神　'+slayer.p.name+' · '+slayer.value+' 杀':'无人开杀戒')+'</small></div>');
    if(top)btn('随行天下第一 · '+top.p.name+'<small>'+w.realm(top.p)+' · '+top.p.action+' · 累计 '+top.p.wins+' 杀</small>',()=>watcher.start(top.p,true),'primary').id='watchChampion';
    const star=w.favoriteActor(),challenger=w.challenger(rows),hot=challenger&&w.riseOf(challenger);
    const pair=challenger&&w.ringEligible(star),busy=pair&&w.ringReason(star);
    if(star||w.favorite&&fallOf(w.favorite)){
      info('<div id="starPair" class="rivalActions"></div>');
      const pos=p=>rows.findIndex(r=>r.p===p)+1;
      const stats=p=>'<small>'+school(p)+' · 战力 '+w.might(p)+'</small>';
      const left=star?btn('★ '+star.name+'<small>偏爱 · '+(pos(star)?'第 '+pos(star)+' 名':w.realm(star))+'</small>'+stats(star),()=>gift(star,again)):
        btn(w.favorite.name+'<small>已陨落 · 追传人</small>',()=>legacy(fallOf(w.favorite),again));
      left.id='starCard';$('#starPair').append(left);
      if(challenger){
        const text=(hot?'黑马':'野生')+' · 第 '+pos(challenger)+' 名';
        const right=btn(challenger.name+'<small>'+text+'</small>'+stats(challenger),()=>gift(challenger,again));
        right.id='risingCard';$('#starPair').append(right)
        const reason=star&&challenger.enemy===star.uid?'与主角有旧仇':challenger.harvest?'已摄魂 '+challenger.harvest+' 层':
          hot?.awake?'帝脉返祖':hot?.gain?'突破 '+hot.gain+' 境':challenger.wins?'已胜 '+challenger.wins+' 场':hot?'战力跃升':'';
        const match=star&&w.styleOf(star)===2&&w.styleOf(challenger)===3?'化形大妖能化解过半魂伤':'';
        const noteText=[hot&&hot.year+' 年从第 '+hot.from+' 冲到第 '+hot.pos,reason,match].filter(Boolean).join(' · ');
        if(noteText)info('<small class="riseNote">'+challenger.name+'　'+noteText+'</small>')
      }
      if(star&&!w.rival&&w.ringReason(star))info('<small class="riseNote">'+star.name+' · '+w.ringReason(star)+(busy?'，空闲时再确认开打':'，暂不能入场')+'</small>')
    }else btn('挑个凡人 · 旧神馈赠',chooseGift,'primary').id='firstGift';
    info('<div class="rivalActions"><button id="topBattle">'+(w.rival?'回到战场':busy?'等两人空闲':pair?'两人对撞':'抓人开斗')+'</button><button id="topThrone">仙帝 · 不限</button></div>');
    $('#topBattle').onclick=()=>w.rival?watch():busy?invite(star,challenger):pair?arrange(star,challenger,again):arrange(null,null,again);
    $('#topThrone').onclick=()=>law(again);
    if(!w.rival){
      const evBtn=btn('演化五年',()=>{
        const hadStar=!!w.favoriteActor();
        evolveYears(5,evBtn,again,()=>{
          if(hadStar&&!w.favoriteActor())return '偏爱主角已陨落';
          if(hadStar&&w.time%16===0){
            const challenger=w.challenger(w.leaders()),rise=challenger&&w.riseOf(challenger);
            if(rise?.year===w.year&&rise.pos<=3)return '黑马'+challenger.name+'冲至第'+rise.pos+'名'
          }
          return ''
        })
      });
      evBtn.id='evolveFive'
    }
    if(w.lastRival||w.fallen?.length){
      info('<div class="rivalActions" id="battleHistory"></div>');
      if(w.lastRival){
        const last=btn('上场战报',()=>report(w.lastRival,again));last.id='lastRival';$('#battleHistory').append(last)
      }
      if(w.fallen?.length)$('#battleHistory').append(btn('陨落留痕 · '+w.fallen.length,()=>archive(again)))
    }
    info('<div id="rivalTabs" class="rivalActions"></div>');
    keys.forEach((k,i)=>{
      const b=btn(labels[i],()=>board(k,back),k===key?'primary':'');b.dataset.leader=k;b.title=labels[i]+'榜';$('#rivalTabs').append(b)
    });
    if(key==='book'){
      const vols=w.volumeRanks().slice(0,12);
      info('<small>按击杀时的主修记功。孤本与注本单独排行，旧档从更新后记起。</small>');
      if(vols.length){
        info('<h3>孤本与注本榜</h3>');
        for(const row of vols){
          const n=row.owners.length;
          const ownText=!n?'已失传':row.rare?'孤本 · 仅 '+row.owners[0].name:n+' 人主修';
          const tier=['初注','再编','定本'][row.tier-1]||'注本';
          const b=btn('<span>《'+row.title+'》<small>'+tier+' · '+(row.author||'无名')+' · '+ownText+'</small></span><b>'+row.kills+' 杀 ›</b>',()=>{
            if(row.v)volumePage(row.v,row.owners)
          },'smithRow');
          b.dataset.volume=row.id;b.disabled=!row.v
        }
      }
      info('<h3>五大功法总榜</h3>');
      for(const row of w.bookRanks()){
        const n=row.owners.length;
        const b=btn('<span>《'+row.name+'》<small>'+(n===1?'仅 '+row.owners[0].name+' 主修':n+' 人主修')+'</small></span><b>'+row.kills+' 杀 ›</b>',()=>{
          show('rivalOwners','《'+row.name+'》');
          btn('返回功法榜',again);
          list('power',p=>gift(p,()=>b.click()),{},true,p=>p.book===row.id)
        },'smithRow');
        b.disabled=!n
      }
      btn('功法谱 · 查传承与卷本',()=>daoBook(1))
    }else{
      info('<small>'+(key==='power'?'按同境攻防、装备与术法估算，点人天赐或约战。':key==='root'?'按主灵根占比排序。':key==='wins'?'实战击杀含妖兽，切磋不计。':'优先显示境界最高者。')+'</small>');
      list(key,(p,remember)=>gift(p,()=>board(key,back,remember)),state)
    }
    btn('‹ 返回',back)
  }
  function archive(back){
    show('fallen','陨落留痕');
    btn('‹ 返回天榜',back);
    for(const e of w.fallen)btn(e.year+' 年　'+e.name+' · '+ranks[e.rank]+
      '<small>'+(e.killer?'败于'+e.killer.name:'陨落')+(e.spring!=null?(e.rank===20?' · 帝陨灵脉':' · 遗泽灵脉'):'')+' · 查看传人 ›</small>',
      ()=>legacy(e,()=>archive(back)),'row')
  }
  function legacy(e,back=()=>board()){
    show('legacy',e.name+' · 陨落留痕');
    const again=()=>legacy(e,back),spring=w.springs[e.spring],heirs=w.traces(e);
    info('<div class="rivalTop"><b>'+e.year+' 年 · '+ranks[e.rank]+' · 生前 '+e.wins+' 杀</b><small>'+
      (e.killer?'死于'+e.killer.name+'之手':'身陨道消')+(e.newSpring?(e.rank===20?'，战场化为新灵脉':'，灵气凝为新脉'):spring?(e.rank===20?'，灵气归入旧脉':'，遗泽归入旧脉'):'')+
      (e.title?'<br>遗卷《'+e.title+'》':'')+(spring?.inscription?.id===e.volume&&e.volume?' · 等待后人参悟':'')+'</small></div>');
    const killer=e.killer&&w.rivalActor(e.killer),next=fallOf(e.killer);
    if(killer&&!killer.beast)btn('仇家 · '+killer.name+'　'+w.realm(killer),()=>gift(killer,again));
    else if(next&&next!==e)btn('仇家 '+next.name+' 已陨落'+(next.killer?' · 败于'+next.killer.name:'')+' ›',()=>legacy(next,again)).id='fallenKiller';
    if(e.reader){
      const reader=w.rivalActor(e.reader),msg=e.reader.year+' 年 · '+(reader||e.reader).name+' 在此悟得遗卷';
      if(reader)btn(msg+' ›',()=>gift(reader,again)).id='inscriptionReader';
      else info('<small>'+msg+'</small>')
    }
    const heir=!w.rival&&w.avenger(e,heirs);
    if(heir){
      const wait=w.ringReason(heir)||w.ringReason(killer);
      const kin=heir.parent===e.uid||heir.second===e.uid?'子嗣':'亲传';
      btn(kin+'寻仇 · '+heir.name+' 对 '+killer.name+'<small>'+(wait?'等两人空闲后再确认':'查看对阵，确认后开打')+'</small>',
        ()=>wait?invite(heir,killer,again):arrange(heir,killer,again),'primary').id='avenge'
    }
    btn((spring?(e.rank===20?'帝陨灵脉':'遗泽灵脉'):'陨落之地')+' · 灵气 '+w.qiAt(spring||e)+' ›',()=>qiView.start(spring||e)).id='fallSite';
    const holder=e.item&&heirs.find(({p})=>p.item?.id===e.item.id)?.p;
    if(e.item)btn('追查 '+w.relicName(e.item)+' · 器号 '+e.item.id+(holder?' · '+holder.name+' 持有':''),()=>{
      if(!forgeView.trace(e.item.id))note('此器已散失或正在转运')
    }).id='fallRelic';
    if(!w.rival){
      const legBtn=btn('演化五年 · 看后世传承',()=>{
        const hadInsc=!!(e.volume&&w.springs[e.spring]?.inscription?.id===e.volume);
        const startAwake=w.records['帝脉返祖']||0;
        evolveYears(5,legBtn,again,()=>{
          if(hadInsc&&e.reader)return e.reader.name+'已悟得遗卷';
          if((w.records['帝脉返祖']||0)>startAwake)return '有后人觉醒帝脉返祖';
          return ''
        })
      });
      legBtn.id='legacyEvolve'
    }
    btn('‹ 返回',back);
    info('<h3>传人和持宝者 · '+heirs.length+'</h3>');
    if(!heirs.length)info('<small>此刻没有在世传人。'+(e.volume&&spring?.inscription?.id===e.volume?'低阶修士来此打坐有机会承接遗卷。':'')+'</small>');
    for(const {p,tags} of heirs){
      const b=btn(p.name+' · '+w.realm(p)+'<small>族谱第 '+p.generation+' 代 · '+tags.join(' · ')+' ›</small>',()=>gift(p,again),'row');
      b.dataset.heir=p.uid
    }
  }
  function law(back){
    show('throne','在世仙帝');
    const seats=w.emperors().filter(p=>!p.outworld);
    info('<div class="rivalTop"><b>在世仙帝 '+seats.length+' 人 · 名额不限</b><small>证道后可与诸帝并立</small></div>');
    if(w.kingdoms)info('<p>外敌来犯，仙帝有护族之责。同族内战不参战。</p>');
    for(const p of seats)btn(p.name+' · '+(w.kingdoms?w.allegiance(p)+'族 · ':'')+p.action,()=>{close();center(p);inspect(p)},'row');
    btn('‹ 返回',back)
  }
  function gift(p,back=()=>board()){
    if(!p||w.person(p.uid)!==p){back();return}
    show('godGift',p.name+' · 天赐');
    const again=()=>gift(p,back);
    function summary(msg){
      set('#giftStats',(w.favoriteActor()===p?'★ ':'')+school(p)+' · '+w.realm(p)+' · '+w.rootName(p)+'灵根 · 战力 '+w.might(p));
      set('#giftGear',(p.item?w.relicName(p.item)+' '+p.item.level+' 品':'未携法宝')+'　'+(w.edition(p)?w.volumeTitle(p.volume):p.book!=null?w.bookName(p.book):'未修功法'));
      set('#giftResult',msg||(p.rank?w.schoolList()[w.styleOf(p)].trait+(p.harvest?' · 魂力 '+p.harvest+' 层':''):'点「偏心造神」可立即入道'));
      $('h2').textContent=p.name+' · 天赐';
      $('#giftFight').disabled=!!w.ringReason(p);
      $('#giftFight').title=w.ringReason(p);
      $('#bestowroot').value=w.rootName(p);
      $('#bestowschool').value=w.styleOf(p);
      $('#starGift').textContent='偏心造神 · '+(p.rank<5?'拔至化神':'保留境界')
    }
    const apply=(key,v)=>{
      const msg=w.giftTo(p,key,v);stamp=-1;refresh();
      summary(msg||({rank:'请选择更高境界，渡劫和受困时无法提升',name:'限一至八个汉字、字母、数字或间隔号'}[key]||'此时无法授予'));
      if(msg)tone(655);
    };
    info('<div class="rivalTop"><b id="giftStats"></b><small id="giftGear"></small></div>'+
      '<button id="starGift" class="primary"></button><small>混沌灵根 · 赤霄定本 · 三品流火印 · 帝流浆<br>替换主修与法宝，附近修士也能沾光。</small>'+
      '<div class="rivalActions"><button id="giftRain">脚下帝流浆</button><button id="letGo">放手演化</button></div>'+
      '<div class="rivalActions"><button id="giftFind">落到地图</button><button id="giftFight" class="danger">抓去生死斗</button></div>'+
      '<div id="giftResult" role="status"></div>');
    $('#starGift').onclick=()=>apply('favor');
    const fate=btn(w.destined(p)?'天命 · 看他杀穿三界':'天命 · 从此境一路成帝',()=>mandateView.open(p),'fateLink');
    fate.id='giftFate';$('#giftResult').after(fate);
    if(p.job?.duelField&&!w.destined(p))fate.disabled=true;
    $('#giftRain').onclick=()=>{
      const n=w.floodQi(p);
      summary('脚下灵气 '+w.qiAt(p)+' · 周围 '+n+' 人修为充盈');tone(720)
    };
    $('#letGo').onclick=()=>{
      w.chooseFavorite(p);select(0);center(p);paused=false;stamp=-1;refresh();
      note(p.name+'自行修行中，点天榜看谁追了上来')
    };
    if(p.job?.duelField){
      for(const id of ['starGift','giftRain','letGo'])$('#'+id).disabled=true;
      btn('回到战场',()=>watch(),'primary')
    }
    $('#giftFind').onclick=()=>{select(0);center(p);scale=12;inspect(p)};
    $('#giftFight').onclick=()=>arrange(p,null,again);
    const fields=[
      ['name','改名','<input aria-label="新名字" maxlength="8">'],
      ['root','洗灵根',opt('混沌','混沌灵根 · 五行俱全')+['金','木','水','火','土'].map(k=>opt(k,'纯'+k+'灵根')).join('')],
      ['school','改流派',w.schoolList().map((s,i)=>opt(i,s.name+' · '+s.trait.split('，')[0])).join('')],
      ['rank','拔境界',ranks.map((v,i)=>i?opt(i,v):'').join('')],
      ['book','赐定本',books.map((v,i)=>opt(i,v.name+' · '+v.text)).join('')],
      ['relic','赐神装',treasures.map((v,i)=>opt(i,'三品'+v.name+' · '+v.text)).join('')]
    ];
    for(const [key,title,options] of fields){
      info('<div class="giftLine">'+(key==='name'?options:'<select aria-label="'+title+'">'+options+'</select>')+'<button data-bestow="'+key+'">'+title+'</button></div>');
      const b=body.lastElementChild.lastElementChild,field=b.previousElementSibling;
      field.id='bestow'+key;field.value=({name:p.name,root:p.root,school:w.styleOf(p),rank:Math.min(20,Math.max(p.rank+1,18)),book:1,relic:1})[key];
      b.onclick=()=>apply(key,['root','name'].includes(key)?field.value:+field.value)
    }
    btn('气血灵息回满',()=>apply('restore')).id='restoreGift';
    btn('修真之路 · 神通与经历',()=>ascendView.person(p,again));
    btn('‹ 返回',back).id='giftBack';summary()
  }
  function portrait(b,p,i){
    b.style.setProperty('--side',colors[i]);
    b.innerHTML='<canvas width="100" height="90"></canvas><b>'+p.name+' ›</b><small>'+school(p)+' · '+w.realm(p)+'</small>'+
      '<small>'+w.rootName(p)+'灵根 · '+Math.ceil(p.hp)+' 血</small><strong>战力 '+w.might(p)+'</strong>'+
      '<small>'+(p.item?w.relicName(p.item):'无宝')+' · '+p.wins+' 杀</small>';
    const c=b.firstChild.getContext('2d');c.imageSmoothingEnabled=false;c.scale(3.6,3.6);
    figure(c,{...p,left:!!i,job:null},14,23,colors[i],0)
  }
  // Keep an invitation in the map tool only. Never cancel a job or start a
  // lethal fight on the player's behalf, even if the roster changes.
  function invite(a,b,back=()=>board()){
    enter('invite');
    previous=paused;
    source=back;
    items=[a,b].map(({uid,soul,name})=>({uid,soul,name}));
    tray.innerHTML='<div class="rivalLine"><b>'+a.name+' 对 '+b.name+'</b><button id="stopInvite">取消约战</button></div><small id="waitReason"></small>';
    $('#stopInvite').onclick=stop;
    paused=false;dtSum=0;checkInvite()
  }
  function checkInvite(){
    const [a,b]=items.map(ref=>w.rivalActor(ref));
    if(!w.ringEligible(a)||!w.ringEligible(b)||w.rival){
      const missing=items[!w.ringEligible(a)?0:1];
      stop();note(w.rival?'另有生死斗开场，约战已取消':missing.name+'已无法参战，约战已取消');
      return false
    }
    const busy=w.ringReason(a)?a:w.ringReason(b)?b:null;
    if(busy){
      set('#waitReason',busy.name+w.ringReason(busy)+' · 空闲后再确认，尚未开打');
      return false
    }
    const back=source;
    stop();arrange(a,b,back);tone(580);return true
  }
  function arrange(a,b,back=close,bet=null){
    if(w.rival)return watch();
    const rows=w.leaders(),free=rows.map(r=>r.p).filter(p=>!w.ringReason(p));
    const star=w.favoriteActor();
    const queued=!a&&!b&&w.ringEligible(star)&&w.ringReason(star)&&w.challenger(rows);
    a=a||(free.includes(star)&&star!==b?star:free.find(p=>p!==b));
    const enemy=a?.enemy&&w.person(a.enemy);
    b=b||(star&&a===star&&w.challenger(rows))||(enemy&&free.includes(enemy)?enemy:free.find(p=>p!==a));
    show('rivalPlan','生死斗 · 换将');
    if(queued)btn('★ '+star.name+w.ringReason(star)+' · 约战'+queued.name+'，等两人空闲',()=>invite(star,queued,back)).id='waitStar';
    if(!a||!b||a===b||w.ringReason(a)||w.ringReason(b)){
      info('<p>需要两名年满十二、已入道且没有要务的修士。</p>');
      btn('去投放修士',deploy,'primary');btn('‹ 返回',back);return
    }
    const pair=[a,b],again=()=>arrange(a,b,back,bet);
    info('<div id="rivalPair"></div><div class="rivalActions" id="favor"></div>');
    pair.forEach((p,i)=>{
      const card=btn('',()=>{
        show('rivalRoster','替换'+p.name);
        btn('在地图上抓人',()=>pickMap(pair,i,back),'primary').id='chooseGround';
        btn('‹ 返回对阵',again);
        list('power',q=>arrange(i?a:q,i?q:b,back),{},false,q=>!w.ringReason(q)&&q!==pair[1-i])
      },'rivalCard');
      card.dataset.side=i;portrait(card,p,i);$('#rivalPair').append(card);
      const favorite=btn('看好'+p.name,()=>{
        bet=bet===i?null:i;
        Array.from($('#favor').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===bet)))
      });
      favorite.setAttribute('aria-pressed',String(i===bet));$('#favor').append(favorite)
    });
    const ground=pair.map(p=>w.qiAt(p));
    const styles=pair.map(p=>w.styleOf(p)),avenger=pair.find((p,i)=>p.enemy===pair[1-i].uid);
    const clue=avenger?avenger.name+'为报旧仇，出手更重':styles.includes(2)&&styles.includes(3)?'大妖化解过半魂伤，半血后兽化':
      styles.includes(2)&&styles.includes(1)?'噬魂穿盾，体修要抢先近身':
      styles.includes(1)&&styles.includes(0)?'体修能扛术伤，贴身压制剑修':styles.includes(3)?'大妖半血兽化':styles.includes(0)?'剑修脚下灵气满 320 出招更快':'';
    if(ground)info('<small id="fieldInfo">开局灵气　左 '+ground[0]+' · 右 '+ground[1]+(clue?'　'+clue:'')+'</small>');
    info('<p class="risk">双方从原地出发，保留气血和灵息。沿途可能遭遇其他敌人，阵亡会留下仇怨。</p>');
    btn('原地出发 · 生死斗',()=>launch(a,b,null,bet),'danger').id='fightNow';
    btn('我来选地 · 找灵脉或点陆地',()=>pickMap(pair,2,back,bet)).id='pickField';
    btn('一人战众 · 邀低阶修士围攻'+a.name,()=>swarm(a,again)).id='swarm';
    btn('抓人 · 在地图上重选两人',()=>pickMap([],0,back)).id='catchTwo';
    const actions=btn('给 '+a.name+' 天赐',()=>gift(a,again));actions.id='giftLeft';
    btn('给 '+b.name+' 天赐',()=>gift(b,again));
    if(w.lastRival)btn('上场战报',()=>report(w.lastRival,again));
    btn('‹ 返回',back)
  }
  function swarm(a,back){
    show('swarm','一人战众 · '+a.name);
    const pool=w.lowRanks(a);
    info('<div class="rivalTop"><b>'+school(a)+' · '+w.realm(a)+'　战力 '+w.might(a)+'</b><small>就近选炼气至元婴修士。所有人同时出发，沿途可以交手，主将没有额外加成。</small></div>');
    if(pool.length<2)info('<p>还没有两名空闲的低阶修士，等他们入道后再来。</p>');
    else{
      const count=Math.min(10,pool.length);
      info('<div class="giftLine"><select id="packSize" aria-label="围攻人数">'+
        [...new Set([2,5,10,20,50,100,pool.length])].filter(n=>n<=pool.length).map(n=>opt(n,'一人对 '+n+' 人')).join('')+
        '</select></div><small id="packNames"></small><p class="risk">真身参战，阵亡会失去性命与法宝。</p>');
      const size=$('#packSize');size.value=count;
      const group=()=>pool.slice(0,+size.value);
      size.onchange=()=>set('#packNames',group().map(p=>p.name).join('、'));size.onchange();
      btn('从各处赶来',()=>launch(a,group()[0],null,null,group().slice(1)),'danger').id='startPack';
      btn('指定会合处',()=>pickMap([a,...group()],2,back)).id='placePack'
    }
    btn('‹ 返回',back)
  }
  let pickAt=0,source,stampRank=18,styleId=0;
  function pickMap(pair,idx,back,bet=null){
    enter('pick');items=pair.slice();pickAt=idx;source=back;choice=bet;
    tray.innerHTML='<div class="rivalLine"><b id="pickHint"></b><button id="abortPick">取消</button></div>';
    $('#abortPick').onclick=()=>pair.length===2?arrange(...pair,back,bet):stop();
    set('#pickHint',idx===2?'点陆地会合 · 赤枯 青平 金盛':'点地图上的修士 · 抓取'+(pair.length?'替补':'第一人'))
    if(idx!==2)return;
    const rich=w.springs.filter(v=>w.dry(v.x,v.y)&&pair.every(p=>w.reachable(p,v)))
      .sort((a,b)=>w.qiAt(b)-w.qiAt(a))[0];
    if(rich){
      const jump=document.createElement('button');jump.id='springFight';
      jump.textContent='前往灵脉 · 灵气 '+w.qiAt(rich);
      jump.onclick=()=>launch(pair[0],pair[1],rich,bet,pair.slice(2));
      tray.append(jump)
    }
  }
  function deploy(){
    enter('deploy');
    tray.innerHTML='<div class="rivalLine"><b>投放修士</b><button id="tribeDeploy">五旗</button><select id="dropRank" aria-label="投放境界">'+
      [3,5,10,18,19,20].map(n=>opt(n,ranks[n])).join('')+'</select><button id="exitDrop">完成</button></div>'+
      '<div class="rivalActions" id="schools"></div><small id="dropHint"></small><button id="dropFight" hidden>相约一战</button>';
    const selectRank=$('#dropRank');selectRank.value=stampRank;selectRank.onchange=()=>stampRank=+selectRank.value;
    const choose=i=>{
      styleId=i;
      Array.from($('#schools').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      set('#dropHint',w.schoolList()[i].trait+' · 点陆地投放，异派相距 36 格内会死斗')
    };
    w.schoolList().forEach((s,i)=>{
      const b=document.createElement('button');b.dataset.school=i;b.textContent=s.name;
      b.onclick=()=>choose(i);$('#schools').append(b)
    });
    choose(styleId);
    $('#tribeDeploy').onclick=()=>tribeView.prepare();
    $('#exitDrop').onclick=()=>stop();
    $('#dropFight').onclick=()=>arrange(placed[placed.length-2],placed[placed.length-1],deploy)
  }
  function hitTest(x,y){
    let best=34,selected;
    for(const p of w.people){
      if(p.beast||p.job?.aboard||toolMode==='pick'&&(w.ringReason(p)||items[1-pickAt]===p))continue;
      const pt=residentPose(p),d=Math.hypot(X(pt.x)-x,Y(pt.y)-y-Math.min(52,scale*3));
      if(d<best){best=d;selected=p}
    }
    return selected
  }
  function tap(a,x,y){
    if(owner!==w)return false;
    if(toolMode==='deploy'){
      const p=w.releaseFighter(a,styleId,stampRank);
      if(!p){note(w.people.length>=400?'人口已满，试试给现有修士天赐':'请点陆地');return true}
      placed.push(p);stamp=-1;refresh();tone(530);
      const first=placed.slice(0,-1).reverse().find(q=>q.school!==p.school&&dist(p,q)<=36);
      if(first&&!w.rival)w.startRival(first,p,null,'流派争锋');
      if(w.rival){watch();return true}
      set('#dropHint',school(p)+p.name+'已入世 · 换个流派放在附近会死斗');
      $('#dropFight').hidden=placed.length<2;
      return true
    }
    if(toolMode==='pick'){
      if(pickAt===2){launch(items[0],items[1],qiView.badgeAt(a),choice,items.slice(2));return true}
      const p=hitTest(x,y);
      if(!p){note('请点未受困、已入道的修士');return true}
      items[pickAt]=p;
      if(items[0]&&items[1])arrange(items[0],items[1],source);
      else{pickAt=1;set('#pickHint','抓到 '+p.name+' · 再点一名对手')}
      return true
    }
    if(toolMode==='gift'){
      const p=hitTest(x,y);if(p)gift(p,chooseGift);else note('点小人或按「从名单选」');return true
    }
    return true
  }
  function chooseGift(){
    enter('gift');
    tray.innerHTML='<div class="rivalLine"><b>天赐 · 点一个小人</b><button id="listGift">从名单选</button><button id="exitGift">退出</button></div>';
    $('#exitGift').onclick=stop;
    function choose(state){
      show('giftRoster','天赐 · 所有人');
      btn('返回地图选人',chooseGift);
      list('rank',(p,previous)=>gift(p,()=>choose(previous)),state,true)
    }
    $('#listGift').onclick=()=>choose()
  }
  function launch(a,b,where,bet,extra=[]){
    if(!w.startRival(a,b,where,extra.length?'一人战众':'生死斗',extra)){note(w.ringReason(a)||w.ringReason(b)||'有人无法抵达，请选择相通的陆地');return}
    watch(bet)
  }
  const formatHit=(r,h)=>(h.actor||r.pair[h.side].name)+' · '+h.name+(h.damage?'  −'+h.damage.toFixed(1):'')+
    (h.heal?'　回血 +'+h.heal.toFixed(1):'')+(h.guard?'　'+h.guard+'应招':'');
  const resultText=r=>r.won<0?r.reason||'未分胜负':r.pair[r.won].name+'胜 · '+
    (r.pack&&r.won===0?w.packLosses(r):r.pair[1-r.won].name+'陨落');
  function report(r,back){
    show('fightReport',r.kind+' · 战报');
    const winner=r.won>=0&&w.rivalActor(r.pair[r.won]);
    const upset=w.upset(r),victor=r.pair[r.won],finish=r.hits.find(h=>h.side===r.won&&h.damage);
    const start=r.pair.every(p=>p.power!=null)?r.pair.map(p=>
      '<small>'+(p.favorite?'★ ':p.wild?'野生 ':'')+p.name+' · '+w.schoolList()[p.style].name+' · 战力 '+p.power+' · '+Math.ceil(p.start)+' 血</small>').join(''):'';
    const ground=r.pair[0].qi!=null?'<small>开局灵气　左 '+r.pair[0].qi+' · 右 '+r.pair[1].qi+'</small>':'';
    const end=victor&&start?'<small class="closeCall">'+victor.name+' 最低 '+Math.ceil(victor.low)+' 血，终场 '+Math.ceil(r.hp[r.won])+' 血'+
      (finish?' · 制胜招 '+finish.name:'')+(r.loot?' · 夺得'+w.relicName(r.loot):'')+'</small>':'';
    info('<div class="rivalTop"><b>'+(upset?upset+' · ':'')+(r.pack?r.pair[0].name+' 对 '+r.total+' 人':r.pair.map(p=>p.name).join(' 对 '))+'</b>'+start+'<small>'+
      resultText(r)+'　'+(r.end-r.at)+' 刻'+(r.pack?' · 应战 '+r.pack.length+'/'+r.total+' 人'+(r.won!==0?' · '+w.packLosses(r):''):'')+'</small>'+ground+end+'</div>');
    if(r.pack&&r.interference)info('<small>场外介入 · '+r.interference.killer+'截杀'+r.interference.target+'</small>');
    if(winner)btn('胜者再战 · '+winner.name,()=>arrange(winner,null,back),'primary');
    const e=r.won>=0&&fallOf(r.pair[1-r.won]);
    if(e)btn(e.name+' · 陨落留痕，查遗宝与传人',()=>legacy(e,()=>report(r,back))).id='readLegacy';
    info('<h3>最后十次交手</h3>');
    for(const h of r.hits)info('<p>'+(h.at-r.at)+' 刻　'+formatHit(r,h)+'</p>');
    btn('‹ 返回',back)
  }
  function watch(bet=null){
    if(!w.rival)return;
    if(w.rival.breach&&w.chosenOne())return mandateView.open();
    enter('live');current=w.rival;choice=bet;previous=paused;paused=false;dtSum=0;
    followFight=true;
    document.body.classList.add('rivalLive');
    tray.innerHTML='<div id="liveBars">'+current.pair.map((p,i)=>
      '<div style="--side:'+colors[i]+'"><b>'+(choice===i?'★ ':'')+p.name+' · '+ranks[p.rank]+'</b><progress max="100" value="100"></progress><small></small></div>').join('')+
      '</div><div id="liveHit" role="status"></div><div id="livePrev"></div>'+
      '<div class="rivalActions" id="liveBtns"><button id="holdFight">暂停</button><button id="followFight">自由镜头</button><button id="closeFight">收起</button></div>';
    $('#holdFight').onclick=()=>{paused=!paused;refresh();update()};
    $('#closeFight').onclick=()=>{stop();refresh()};
    $('#followFight').onclick=()=>{followFight=!followFight;update(0)};
    refresh();update()
  }
  function step(){
    if(owner===w&&toolMode==='invite')return checkInvite();
    if(!live())return false;
    if(w.rival===current)return false;
    if(w.lastRival!==current){stop();return false}
    toolMode='result';renderStats();
    const r=current,i=r.won,winner=i>=0&&w.rivalActor(r.pair[i]);
    const upset=w.upset(r),fall=winner&&fallOf(r.pair[1-i]);
    set('#liveHit',(upset?upset+' · ':'')+resultText(r));
    set('#livePrev',(choice!=null&&winner?(choice===i?'看中了！':'看走眼了 · '):'')+(winner?winner.streak+' 连胜 · 余血 '+Math.ceil(winner.hp):'')+'　共 '+(r.end-r.at)+' 刻'+(r.loot?' · 夺得'+w.relicName(r.loot):''));
    $('#liveBtns').innerHTML=(winner?'<button id="againFight">再战</button><button id="saveFighter">天赐</button>':'')+
      '<button id="readFight">战报</button>'+(fall?'<button id="traceFall">留痕</button>':'')+'<button id="leaveField">收场</button>';
    if(fall)$('#traceFall').onclick=()=>{legacy(fall,()=>report(r,close))};
    if(winner){
      $('#againFight').onclick=()=>{arrange(winner)};
      $('#saveFighter').onclick=()=>{gift(winner)}
    }
    $('#readFight').onclick=()=>{report(r,close)};
    $('#leaveField').onclick=()=>{stop();refresh()};
    stamp=-1;refresh();tone(320);return false
  }
  function renderStats(){
    const r=current;
    current.pair.forEach((a,i)=>{
      const p=w.rivalActor(a),el=$('#liveBars').children[i];
      if(r.pack&&i){
        const caption='围攻 · '+r.pack.length+' / '+r.total+' 人';
        if(el.firstChild.textContent!==caption)el.firstChild.textContent=caption;
        const bar=el.children[1],stats=w.packLosses(r);
        if(bar.max!==r.total)bar.max=r.total;
        if(bar.value!==r.pack.length)bar.value=r.pack.length;
        if(el.lastChild.textContent!==stats)el.lastChild.textContent=stats;
        return
      }
      const hp=p?.hp||0;
      if(el.children[1].value!==hp)el.children[1].value=hp;
      const status=p?[w.stoned(p)?'石化':'',p.job?.feral?'兽化':['断灵','息尽'].includes(p.action)?p.action:'',p.wardUntil>w.time?'灵域':'',p.decree?'帝印':'',p.ember?'燃烧':''].filter(Boolean):[];
      const resource=p&&['气'+w.qiAt(p)+' 息'+(p.spirit||0),'息 '+(p.spirit||0),'魂力 '+(p.harvest||0),'息 '+(p.spirit||0)][w.styleOf(p)];
      const s=p?'血 '+Math.ceil(hp)+' · '+resource+' · '+(status[0]||school(p)):'陨落';
      if(el.lastChild.textContent!==s)el.lastChild.textContent=s
    });
    const lead=w.rivalActor(r.pair[0]),next=lead&&w.rivalTarget(lead);
    const apart=next?Math.round(dist(lead,next)):0;
    const toSite=r.meet&&lead&&next&&r.met==null?Math.ceil(Math.max(dist(lead,r.meet),dist(next,r.meet))):0;
    set('#liveHit',r.hits.length?formatHit(r,r.hits[0]):r.kind+(toSite>2?' · 距约战地尚有 '+toSite+' 格':
      apart>9?' · 赴战，尚距 '+apart+' 格':' · 即将交手'));
    set('#livePrev',r.hits.length>1?formatHit(r,r.hits[1]):'拖动或缩放可自由查看战场')
  }
  function update(dt=0){
    if(!live())return;
    if(current!==w.rival){step();return}
    const p=w.rivalActor(current.pair[0]),q=p&&w.rivalTarget(p);
    if(followFight&&p)fieldView.follow(p,q,tray.getBoundingClientRect().top,dt);
    renderStats();set('#holdFight',paused?'继续':'暂停');
    set('#followFight',followFight?'自由镜头':'追看交手')
  }
  function marks(){
    if(owner!==w){
      const star=w.favoriteActor();
      if(!star||star.job?.aboard||mode||tool||qiView.active||window.sceneWatch?.subject||window.clashView?.active)return;
      const point=residentPose(star),x=X(point.x),y=Y(point.y)-Math.max(18,scale*7.6);
      if(x<8||x>width-8||y<8||y>height-8)return;
      g.save();g.font='bold 15px sans-serif';g.textAlign='center';g.lineWidth=3;
      g.strokeStyle='#462c12';g.fillStyle='#ffdc6e';g.strokeText('★',x,y);g.fillText('★',x,y);g.restore();return
    }
    const nearest=live()&&current.pack&&w.rivalTarget(w.rivalActor(current.pair[0]));
    let firstLabel;
    const group=nearest?[current.pair[0],nearest]:spectating()?current.pair:toolMode==='deploy'?placed:toolMode==='pick'?items.slice(0,2):[];
    g.save();g.font='bold 14px "Microsoft YaHei",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#102d35';
    group.forEach((a,i)=>{
      const actor=spectating()?w.rivalActor(a):a;
      if(!actor)return;
      const p=residentPose(actor),x=X(p.x),y=Y(p.y),c=colors[i%2];
      g.fillStyle=c;
      const label=spectating()?(toolMode==='result'?(current.won===i?'胜者 · ':current.won>=0?'陨落 · ':''):'')+a.name:school(a)+' · '+a.name;
      const maxWidth=Math.max(75,Math.min(width/2-12,scale*7));
      let top=y-Math.max(28,scale*8);
      if(spectating()){
        if(!i)firstLabel={x,top};
        else if(firstLabel&&Math.abs(firstLabel.x-x)<maxWidth&&Math.abs(firstLabel.top-top)<22)top=firstLabel.top-22
      }
      g.strokeText(label,x,top,maxWidth);g.fillText(label,x,top,maxWidth);
      const h=current?.hits[0];
      if(live()&&h&&h.target===a.uid&&h.side!==i&&h.damage>0&&w.time-h.at<2){
        const ty=top-25-9*(w.time-h.at+dtSum);
        g.font='bold 21px "Microsoft YaHei",sans-serif';g.fillStyle='#ffce83';
        const n='−'+h.damage.toFixed(1);g.strokeText(n,x,ty);g.fillText(n,x,ty);g.font='bold 14px "Microsoft YaHei",sans-serif'
      }
    });
    g.restore()
  }
  $('#topRank').onclick=()=>board();$('#addRival').onclick=deploy;
  $('#grabRival').onclick=()=>w.rival?watch():arrange();
  $('#godGift').onclick=chooseGift;$('#qiQuick').onclick=()=>qiView.start();
  refresh();
  return {refresh,board,gift,law,stop,tap,marks,update,step,legacy,fallOf,report,arrange,
    manual(){followFight=false},get spectating(){return spectating()},get picking(){return owner===w&&!spectating()&&toolMode!=='invite'},get live(){return live()},
    get pickingField(){return owner===w&&toolMode==='pick'&&pickAt===2},
    get closeFight(){return live()&&!!(current?.met!=null||current?.hits.length||w.rivalActor(current.pair[0])?.conjure)}}
})();

;
'use strict';
window.tribeView=(()=>{
  const tray=$('#tribeTray'),hud=$('#hud'),menuBtn=$('#openTribes');
  const kinds=w.tribeList(),all=kinds.map(t=>t.key);
  const glyphs={
    人:'M12 2 15 7 13 16H11L9 7Z M6 15 12 17 18 15 M12 17V22 M9 22H15',
    妖:'M4 3 9 8H15L20 3 19 13 12 21 5 13Z M8 12 10 13 M16 12 14 13 M11 16H13',
    魔:'M12 2Q19 10 15 13L20 10Q22 19 12 22Q2 19 4 9L8 12Q7 7 12 2Z M12 14 10 18 12 20 14 18Z',
    巫:'M12 2 16 9 12 19 8 9Z M8 10 2 6 5 13 10 16 M16 10 22 6 19 13 14 16 M6 20 12 22 18 20',
    冥:'M14 2A10 10 0 1 0 22 15Q8 17 14 2Z M18 4V10 M15 7H21'
  };
  const crest=t=>'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="'+glyphs[t.key]+'"/></svg>';
  let owner,stage='',size=8,keys=[],hoverKey,marked=[];
  const tint=t=>'style="--tribe:'+t.color+';--ink:'+t.ink+'"';
  const ready=()=>owner===w&&stage==='live';
  const ambient=new Set(['归灵','精进','悟法','明魂','传功','疗伤','共脉','援护','突破','立脉','炼气','聚灵']);
  const quiet=fx=>!!mapLife.effects[fx.type]||ambient.has(fx.type);
  function stop(){
    if(!owner)return;
    owner=null;stage='';keys=[];hoverKey=null;
    tray.hidden=true;tray.replaceChildren();hud.classList.remove('tribeMode');
    canvas.classList.remove('using')
  }
  function open(stageName){
    select(0);owner=w;stage=stageName;
    $('#tip').hidden=true;
    tray.hidden=false;hud.classList.add('tribeMode');tray.dataset.stage=stage
  }
  function prepare(match){
    open('choose');
    tray.innerHTML='<div class="tribeTop"><strong>五旗争霸</strong><div id="tribeSize" aria-label="每旗人数">'+
      [1,8,16].map(n=>'<button data-force="'+n+'">'+(n===1?'单将':n+'人')+'</button>').join('')+
      '</div><button class="tribeExit" aria-label="收起五旗">×</button></div>'+
      '<div class="tribeCards">'+kinds.map(t=>'<button data-race="'+t.key+'" '+tint(t)+'>'+crest(t)+
      '<span>'+t.name+'</span><small>'+t.plane+'界</small></button>').join('')+'</div>'+
      '<div id="tribeTip"></div><div class="tribeActions"><button id="tribeAll">全选</button>'+
      '<button id="tribeStart"></button><button id="tribeNew">新世界</button>'+
      (w.tribes?'<button id="tribeBack">战况</button>':'')+'</div>';
    keys=Array.isArray(match?.keys)?match.keys.slice():all.slice();
    if(match?.size)size=match.size;
    for(const b of tray.querySelectorAll('[data-force]'))b.onclick=()=>{size=+b.dataset.force;choices()};
    for(const b of tray.querySelectorAll('[data-race]'))b.onclick=()=>{
      const key=b.dataset.race;
      if(keys.length===all.length)keys=[key];
      else if(!keys.includes(key))keys.push(key);
      else if(keys.length>1)keys.splice(keys.indexOf(key),1);
      else keys=all.slice();
      hoverKey=key;choices()
    };
    $('#tribeStart').onclick=()=>keys.length===1?note('点地图上的陆地立旗，或再选一族对战'):launch();
    $('#tribeAll').onclick=()=>{keys=all.slice();hoverKey=null;choices()};
    $('#tribeNew').onclick=()=>vacantTribeSlot({keys:keys.slice(),size});
    if($('#tribeBack'))$('#tribeBack').onclick=()=>live();
    $('.tribeExit').onclick=()=>select(0);
    choices()
  }
  function choices(){
    for(const b of tray.querySelectorAll('[data-force]'))b.setAttribute('aria-pressed',+b.dataset.force===size);
    for(const b of tray.querySelectorAll('[data-race]'))b.setAttribute('aria-pressed',keys.includes(b.dataset.race));
    const single=keys.length===1;
    canvas.classList.toggle('using',single);
    const detail=kinds.find(t=>t.key===(single?keys[0]:hoverKey));
    $('#tribeTip').textContent=detail?detail.name+' · '+detail.trait:'五旗各自为战，同界也能交手。单选可在陆地落旗';
    $('#tribeStart').textContent=single?'点陆地放下'+detail.name+' · '+size+'人':
      w.bannerMatch(keys)+' · 各'+size+'人';
    $('#tribeStart').classList.toggle('placing',single);
    $('#tribeNew').hidden=single
  }
  function launch(a){
    const result=w.startTribes(keys,size,a);
    if(!result.ok){note(result.reason);return}
    tone(265);
    if(a&&!w.tribes.active){
      note(bannerName(keys[0])+'已立旗。再选一旗，点另一处陆地');
      keys=all.slice();hoverKey=null;choices();return
    }
    live();
  }
  function frame(points){
    if(!points.length)return;
    const r=hud.getBoundingClientRect(),bar=tray.getBoundingClientRect(),tools=$('#zoom').getBoundingClientRect();
    const top=$('header').getBoundingClientRect().bottom+5,base=bar.top-5;
    const left=r.left+6,right=(tools.width?tools.left:r.right)-6;
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys);
    scale=clamp(Math.min((right-left)/(x2-x1+16),(base-top)/(y2-y1+19)),minScale*.82,points.length===1?10:8);
    cx=(x1+x2)/2+(width-left-right)/(2*scale);cy=(y1+y2)/2+(height-top-base)/(2*scale)-2
  }
  function overview(){frame(w.tribes.flags)}
  function live(){
    if(!w.tribes)return prepare();
    open('live');
    const sides=kinds.filter(t=>w.tribes.clans[t.key]);
    tray.innerHTML='<div class="tribeTicker"><b id="tribeState"></b><span id="tribeLatest"></span>'+
      '<button class="tribeExit" aria-label="收起战况">×</button></div>'+
      '<div id="tribeScore">'+sides.map(t=>'<button data-side="'+t.key+'" '+tint(t)+'><b>'+t.name+'</b><span></span></button>').join('')+'</div>'+
      '<div class="tribeActions"><button id="tribeMore">增援</button><button id="tribeFit">全战场</button>'+
      '<button id="tribeHistory">战报与主将 ›</button></div>';
    for(const b of tray.querySelectorAll('[data-side]'))b.onclick=()=>{
      const side=w.tribeField().get(b.dataset.side),point=side.hero||side.flags[0]||side.people[0];
      if(point){frame([point]);note(side.name+' · '+(side.hero?w.realm(point)+' '+point.name+' · '+point.wins+'胜':'族地'))}
      else note(side.name+'已败，阵斩 '+side.kills+' 人')
    };
    $('#tribeFit').onclick=overview;$('#tribeHistory').onclick=history;$('#tribeMore').onclick=prepare;
    $('.tribeExit').onclick=()=>select(0);refresh();overview()
  }
  function refresh(){
    if(owner&&owner!==w)stop();
    menuBtn.classList.toggle('atWar',!!w.tribes?.active);
    if(!ready())return;
    const war=w.tribes,field=w.tribeField();
    tray.classList.toggle('united',!!war.win);
    setReadout('#tribeState',war.win?bannerName(war.win.key)+'一统':war.draw?'无主':war.active?'争旗中':'族地');
    setReadout('#tribeLatest',war.win?'第'+war.win.year+'年 · 首功 '+war.win.hero+' · '+war.win.flags+'旗':
      paused&&war.active&&w.time===war.start?'已布阵，点顶部 ▶ 开战':war.news[0]?.msg||'');
    for(const b of tray.querySelectorAll('[data-side]')){
      const s=field.get(b.dataset.side),n=s.army.length,f=s.flags.length;
      b.classList.toggle('lost',!n&&!f);
      b.setAttribute('aria-label',s.name+' '+n+'兵 '+f+'旗'+(s.hero?'，定位主将'+s.hero.name:''));
      const next=n||f?n+'兵 '+f+'旗':s.people.length?'遗民':'败';
      if(b.lastChild.textContent!==next)b.lastChild.textContent=next
    }
  }
  function history(){
    const war=w.tribes;
    show('tribeHistory','五旗战报');
    const headline=war.win?bannerName(war.win.key)+'于第'+war.win.year+'年一统 '+war.win.flags+' 处族地':
      war.draw?'第'+war.draw.year+'年，战将尽失。新的旗主可以再起。':
      war.active?'夺下所有族旗，击败其他旗的守军即可一统':'同旗守望，异旗相遇即战';
    info('<p class="intent">'+headline+'</p>');
    btn('回到战场',live,'primary').id='tribeResume';
    const field=[...w.tribeField().values()].sort((a,b)=>b.flags.length-a.flags.length||b.kills-a.kills);
    for(const s of field){
      const p=s.hero;
      info('<div class="tribeEntry" '+tint(s)+'><h3>'+crest(s)+s.name+' · '+s.title+'<small>'+s.people.length+'人 / '+s.army.length+'兵 / '+s.flags.length+'旗</small></h3>'+
        '<small>'+s.plane+'界 · '+s.trait+'</small><div>阵斩 '+s.kills+'　夺旗 '+s.taken+'　新生 '+s.born+'</div></div>');
      if(p){
        const b=btn('',()=>{center(p);inspect(p)});
        b.textContent='查看主将 '+p.name+' · '+w.realm(p)+' · '+p.wins+'胜';b.dataset.hero=s.key
      }
    }
    info('<h3>战局纪要</h3>');
    for(const event of war.news){
      const b=btn('',()=>{live();frame([event])},'row');
      b.textContent=event.year+'年  '+event.msg
    }
  }
  function tap(a,x,y){
    if(owner===w&&stage==='choose'){
      if(keys.length!==1)note('选择一个族徽再点陆地，或直接点下方开战');
      else launch(a);
      return true
    }
    if(tool||mode||!w.tribes||!$('#rivalTray').hidden||!$('#clashDeck').hidden||qiView.active)return false;
    const flag=marked.find(b=>b.world===w&&Math.abs(x-b.x)<b.r&&Math.abs(y-b.y)<b.r);
    if(!flag)return false;
    if(!ready())live();else history();
    return true
  }
  function ground(t){
    const b=pen(g);
    for(const flag of w.tribes.flags){
      const x=flag.x*U,y=flag.y*U;
      if(Math.abs(X(flag.x)-width/2)>width/2+scale*10||Math.abs(Y(flag.y)-height/2)>height/2+scale*10)continue;
      const side=tribeByKey.get(flag.owner);
      g.save();
      g.fillStyle=side.ink+'57';g.strokeStyle=side.color+'df';g.lineWidth=1;
      g.beginPath();g.arc(x,y,7*U,0,2*Math.PI);g.fill();g.setLineDash([3,2]);g.stroke();
      g.restore();
      oval(g,x,y,13,5,'#15293891');oval(g,x,y,11,4,'#d39e61');oval(g,x,y,10,3,side.ink);
      // Timber stockade and raised dais under the banner.
      for(let i=0;i<14;i++){
        if(i===3||i===4)continue;
        const u=x+Math.cos(i*Math.PI/7)*11,v=y+Math.sin(i*Math.PI/7)*3.8;
        b(u-1,v-4,2,5,'#643e2b');b(u-1,v-4,1,4,'#eab16e');b(u-1,v-5,2,1,side.color)
      }
      for(const d of [-1,1]){
        const u=x+d*6;b(u-3,y-5,6,5,'#ffe8aa');b(u-1,y-4,2,4,'#482e28');
        b(u-4,y-6,8,2,side.ink);b(u-3,y-7,6,2,side.color);b(u-2,y-8,4,1,side.ink);b(u-1,y-9,2,1,'#ffdb7b')
      }
      b(x-4,y,8,2,'#fff0ad');b(x-3,y-2,6,2,'#8b5841');b(x-1,y-10,2,9,'#63371e');
      b(x-1,y-10,1,9,'#ffdf88')
    }
  }
  function insignia(p,x,y,t){
    const side=tribeByKey.get(p.race),b=pen(g);
    oval(g,x,y+1,5,1.6,side.ink);oval(g,x,y+1,3.8,.85,side.color);
    const lift=flightHeight(p,t),top=y-lift-15;
    if(p.race==='妖'||p.race==='魔')for(const d of [-1,1]){
      b(x+d*2,top+3,2,2,side.ink);b(x+d*3,top+1,1,3,side.color)
    }
    if(p.race==='冥')b(x+4,top+3+Math.sin(t*4+p.uid),2,3,side.color);
    if(p.race==='巫'&&p.formation>w.time){b(x-4,y-4,1,4,side.color);b(x+4,y-4,1,4,side.color)}
    if(p.hp>0&&(p.hp<99||scale>=5&&ready())){
      b(x-4,top-2,9,2,'#182531');b(x-3.5,top-2,Math.max(1,Math.ceil(8*p.hp/100)),1,side.color)
    }
  }
  function strike(fx){
    const x=X(fx.x),y=Y(fx.y)-scale*2.7,dx=X(fx.fromX)-x,dy=Y(fx.fromY)-scale*2.7-y;
    const a=fx.t/.32;
    if(a>=1)return;
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(scale,scale);
    g.globalAlpha=1-a;g.fillStyle=fx.color;
    g.beginPath();g.moveTo(-2,-1.6);g.quadraticCurveTo(-.8,1.2,Math.hypot(dx,dy)/scale,0);
    g.quadraticCurveTo(-.8,2.6,-2,-1.6);g.fill();
    g.fillStyle='#fffde1';g.fillRect(-.3,-1,.5,2);g.fillRect(-1,-.3,2,.5);g.restore()
  }
  function banners(t){
    marked=[];
    if(window.sceneWatch?.subject||window.mandateView?.active||hud.classList.contains('clearMap'))return;
    g.save();g.textAlign='center';g.textBaseline='middle';
    for(const f of w.tribes.flags){
      const side=tribeByKey.get(f.owner),x=X(f.x),r=clamp(scale*2.9,9,17),y=Y(f.y)-3*scale-r;
      if(x<-r||x>width+r||y<-r||y>height+r)continue;
      const flutter=Math.sin(t*3+f.id)*1.5;
      g.save();g.translate(x,y);
      if(w.tribes.draw)g.globalAlpha=.55;
      g.fillStyle=side.ink;g.strokeStyle='#152631';g.lineWidth=3;
      g.beginPath();g.moveTo(-r,-r);g.lineTo(r,-r);g.lineTo(r,.63*r);g.lineTo(flutter,r*1.15);
      g.lineTo(-r,.63*r);g.closePath();g.stroke();g.fill();
      g.strokeStyle=side.color;g.lineWidth=1.4;g.stroke();
      g.fillStyle='#ffe7a3';g.fillRect(-r-2,-r-1,2*r+4,2);
      g.font='bold '+Math.round(r*1.28)+'px "Microsoft YaHei",sans-serif';
      g.fillStyle='#fffadc';g.fillText(side.mark,0,-r*.06);
      if(f.progress){
        g.fillStyle='#142326';g.fillRect(-r-2,-r-8,2*r+4,5);
        g.fillStyle=tribeByKey.get(f.claim).color;g.fillRect(-r-1,-r-7,(2*r+2)*f.progress/100,3)
      }
      g.restore();marked.push({x,y,r:r+3,world:w})
    }
    g.restore()
  }
  menuBtn.onclick=()=>w.tribes?live():prepare();
  if(tribeEdition&&w.tribes)live();
  return {prepare,live,stop,refresh,tap,ground,banners,insignia,strike,quiet,
    relayout(){if(ready())overview()},get active(){return owner===w}}
})();

;
'use strict';
window.kingdomView=(()=>{
  // Country colours are strokes only. Keep the original ground, buildings
  // and actors completely visible. No ownership texture enters a save.
  let cached,stamp,paths=[],territory;
  const edgeInk='#102536';
  const trim={人:'#37edff',妖:'#98ff52',魔:'#ff6457',巫:'#ffce32',冥:'#dd90ff'};
  // Shared frontiers have a stripe on each side. Offset in screen pixels
  // so the two colours never separate into broken lines at high zoom.
  const directions=[[0,0],[-1,0],[1,0],[0,-1],[0,1]];
  function trace(){
    const seats=w.sects,size=W*H,owner=new Uint8Array(size),strength=new Float32Array(size);
    const counts=new Uint16Array(w.sects.length+1);
    for(const p of w.people)if(p.team)counts[p.team]++;
    function claim(a,id,r){
      if(!id)return;
      const x0=Math.max(1,Math.floor(a.x-r-3)),x1=Math.min(W-2,Math.ceil(a.x+r+3));
      const y0=Math.max(1,Math.floor(a.y-r-3)),y1=Math.min(H-2,Math.ceil(a.y+r+3));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const k=y*W+x;
        if(w.land[k]<3)continue;
        const dx=x+.5-a.x,dy=y+.5-a.y;
        const radius=r+1.4*Math.sin(.27*x+.11*y)+1.3*Math.sin(.32*y-.09*x);
        const score=1-(dx*dx+dy*dy)/(radius*radius);
        if(score>strength[k]){strength[k]=score;owner[k]=id}
      }
    }
    for(const s of w.sects)if(!s.ruin||s.folk)
      claim(s,s.kingdom,(s.folk?19:11)+Math.min(11,counts[s.id]*.36)+Math.min(9,s.stage*3));
    for(const v of w.villages)claim(v,w.villageCountry(v),14+v.level*2);
    for(const v of w.springs)if(!v.dormant)claim(v,w.sect(v.owner)?.kingdom,13);
    territory=owner;
    paths=seats.map(s=>({outline:new Path2D(),runs:[],color:s.folk&&w.sects.some(t=>t!==s&&t.folk===s.folk&&!t.ruin&&t.kingdom===t.id)?s.color:trim[s.folk]||s.color,
      left:W,right:0,top:H,bottom:0}));
    // Merge adjacent runs to keep the per-frame stroke count bounded.
    for(const vertical of [false,true]){
      const across=vertical?W:H,along=vertical?H:W,step=vertical?W:1,back=vertical?1:W;
      for(let i=1;i<across;i++){
        let from=0,prior=0;
        for(let j=0;j<along;j++){
          const k=i*back+j*step,a=owner[k-back],b=owner[k];
          const edge=a===b?0:(a<<8)|b;
          if(edge===prior)continue;
          if(prior){
            const left=prior>>8,right=prior&255;
            const line=(id,dir)=>{
              const region=paths[id-1],run=region.runs[dir]??=new Path2D();
              const x=vertical?i:from,y=vertical?from:i,x2=vertical?i:j,y2=vertical?j:i;
              region.left=Math.min(region.left,x);region.right=Math.max(region.right,x2);
              region.top=Math.min(region.top,y);region.bottom=Math.max(region.bottom,y2);
              run.moveTo(x,y);run.lineTo(x2,y2);
              region.outline.moveTo(x,y);region.outline.lineTo(x2,y2)
            };
            if(left)line(left,right?(vertical?1:3):0);
            if(right)line(right,left?(vertical?2:4):0)
          }
          from=j;prior=edge
        }
      }
    }
  }
  function ensureBorders(){
    const sig=[w.revision,w.year,...w.sects.map(s=>s.kingdom),...w.villages.map(v=>w.villageCountry(v)),
      ...w.springs.map(v=>v.dormant?0:v.owner)].join(',');
    if(cached!==w||stamp!==sig){trace();cached=w;stamp=sig}
  }
  function draw(){
    ensureBorders();
    const id=selected||(mode==='sect'?focus?.kingdom:mode==='village'?w.villageCountry(focus):
      mode==='spring'?w.sect(focus?.owner)?.kingdom:0);
    const active=paths[id-1],px=1/scale,weight=clamp(scale*.19+.45,.78,1);
    g.save();g.scale(U,U);g.lineCap='round';g.lineJoin='round';
    // Ink and a solid colour stay legible against both snow and forest.
    // All passes are strokes under the people, with no fog or land tint.
    if(active)g.globalAlpha=.61;
    for(const ink of [true,false]){
      g.lineWidth=(ink?4.4:2.25)*px*weight;
      for(const region of paths){
        if(region===active)continue;
        g.strokeStyle=ink?edgeInk:region.color;
        region.runs.forEach((path,d)=>{
          const [dx,dy]=directions[d],offset=1.32*px*weight;
          g.save();g.translate(dx*offset,dy*offset);g.stroke(path);g.restore()
        })
      }
    }
    if(active){
      g.globalAlpha=1;
      for(const [size,colour] of [[7,edgeInk],[4.8,active.color],[1.55,'#fffde5']]){
        g.lineWidth=size*px*weight;g.strokeStyle=colour;g.stroke(active.outline)
      }
    }
    g.restore()
  }
  function toggle(){
    w.kingdoms.borders=!w.kingdoms.borders;
    save(true);close();note(w.kingdoms.borders?'已显示国界':'已隐藏国界')
  }
  const strip=$('#kingdomStrip'),support=$('#kingdomSupport'),aid=$('#kingdomAid'),report=$('#kingdomReport');
  let owner,selected=0,order='';
  const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  function dismiss(){
    selected=0;support.hidden=true;
    strip.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
  }
  function visit(s){
    if(w!==owner||s.ruin||s.kingdom!==s.id)return;
    if(selected===s.id){
      const leader=w.person(s.chief);
      if(!leader||leader.team!==s.id)return note('国主待选，可先查看都城');
      // Starting the camera closes the strip selection after follow verification.
      sceneWatch.start(leader,true);return
    }
    select(0);$('#tip').hidden=true;selected=s.id;
    if(w.kingdoms.borders){
      ensureBorders();
      const r=paths[s.id-1],tall=width<height;
      const roomX=width-(tall?94:54),roomY=height-(tall?420:185);
      scale=clamp(Math.min(roomX/(r.right-r.left),Math.max(135,roomY)/(r.bottom-r.top)),minScale*.78,6);
      cx=(r.left+r.right)/2+(tall?24/scale:0);
      cy=(r.top+r.bottom)/2+(tall?24/scale:-18/scale)
    }else center(s);
    refresh()
  }
  function tapLand(a){
    if(!w.kingdoms?.borders||window.mapHud?.clean||window.rivalView?.spectating)return false;
    ensureBorders();
    const id=a.x>=0&&a.y>=0&&a.x<W&&a.y<H?territory[index(a.x,a.y)]:0;
    if(!id&&!selected)return false;
    if(!id||id===selected)dismiss();
    else{selected=id;$('#tip').hidden=true;refresh()}
    return true
  }
  function refresh(){
    if(owner!==w){
      dismiss();owner=w;order='';strip.replaceChildren();strip.hidden=true
    }
    if(!w.kingdoms)return;
    const rows=w.kingdomReport(),keys=rows.map(r=>r.s.id).join(',');
    if(order!==keys){
      order=keys;
      const buttons=rows.map(({s})=>{
        const old=strip.querySelector('[data-nation="'+s.id+'"]');
        if(old)return old;
        const el=document.createElement('button');
        el.dataset.nation=s.id;el.style.setProperty('--nation',s.color);
        el.style.setProperty('--ink',s.ink||w.tribeOf({race:s.folk}).ink);
        el.innerHTML='<span><span class="raceMark">'+s.folk+'·</span>'+s.name.slice(0,-1)+'</span><b></b><em>求援</em>';
        el.onclick=()=>visit(s);
        return el
      });
      strip.replaceChildren(...buttons);
      strip.classList.toggle('manyNations',rows.length>5);
      strip.hidden=!rows.length
    }
    const urgent=rows.filter(r=>r.alert&&r.aid).sort((a,b)=>
      Number(b.s.fort<60)-Number(a.s.fort<60)||a.s.fort-b.s.fort||a.count-b.count)[0];
    for(const [i,r] of rows.entries()){
      const el=strip.children[i],s=r.s;
      const count=r.count+'人';
      setText(el.querySelector('b'),count);
      el.style.flexGrow=String(Math.max(1,r.count));
      el.classList.toggle('request',r===urgent);
      el.setAttribute('aria-pressed',String(selected===s.id));
      el.setAttribute('aria-label',s.name+' '+s.folk+'族 '+count+' '+r.alert);
      el.title=s.folk+'族 · '+s.name+'　'+count+'　修士 '+r.cultivators+'　'+(r.alert||'点击定位，再点跟拍国主')
    }
    const r=rows.find(row=>row.s.id===selected);
    if(!r){if(selected)dismiss();return}
    support.hidden=false;
    const {s}=r;
    setText(report.firstChild,s.folk+'族 · '+s.name+'　'+(r.alert||'修士 '+r.cultivators+' 人'));
    setText(report.lastChild,'城防 '+Math.ceil(s.fort)+' · 再点国名跟拍国主');
    aid.hidden=!r.aid;
    aid.dataset.action=r.aid||'';
    setText(aid,r.aid==='招募凡人'?'招募 '+r.recruits+' 人':r.aid==='修复城防'?'城防 +30':r.aid?'赐福 '+r.candidate.name:'')
  }
  aid.onclick=()=>{
    const msg=w.helpKingdom(selected,aid.dataset.action);
    refresh();
    if(!msg){dismiss();return note('战况已变，请重新查看')}
    dismiss();save(true);note(msg)
  };
  report.onclick=()=>book();
  $('#kingdomDismiss').onclick=dismiss;
  refresh();
  function entry(){
    const state=w.kingdoms;
    btn(state.winner?w.sect(state.winner).name+'已统一人界 · 看战果':
      '五国战况 · 人口与灵脉',book,'primary').id='kingdomBook'
  }
  async function switchEdition(){
    if(!readError&&!await save(true))return;
    const url=new URL(location.href);
    url.searchParams.set('mode',kingdomEdition?'sandbox':'kingdoms');
    location.assign(url.href)
  }
  function menu(){
    if(w.kingdoms){
      entry();
      btn('国界轮廓 · '+(w.kingdoms.borders?'开':'关'),toggle).id='toggleBorders'
    }
    btn(kingdomEdition?'返回人界主沙盒':'五国争霸 · 人妖魔巫冥',switchEdition,kingdomEdition?'':'primary').id='switchKingdoms'
  }
  function pick(s){
    if(!w.predictKingdom(s.id))return;
    save(true);close();note('已押'+s.name+'，看谁能统一人界')
  }
  function era(){
    const {winner,contest,split}=w.kingdoms;
    if(winner)return w.sect(winner).name+'一统';
    if(w.capitals().length<2)return '列国重建';
    if(contest)return w.year<contest+foundingPeace?'新国休养':'边境争脉';
    return split?'列国争霸':'五国争霸'
  }
  function book(predict=false){
    const state=w.kingdoms,live=w.capitals(),bet=w.sect(state.pick);
    show('kingdomBook','五国争霸');
    const result=state.winner?w.sect(state.winner).name+'一统人界':live.length<2?'列国重建':
      live.length===2?'两国对峙':live.length===3?'三国鼎立':live.length+' 方势力';
    const since=state.contest,rest=since+foundingPeace-w.year;
    const date=state.winner?'灵历 '+state.year+' 年统一 · 至今 '+(w.year-state.year)+' 年':
      '灵历 '+w.year+' 年'+(since?' · '+era()+(rest>0?'还剩 '+rest+' 年':''):'');
    const wager=bet?'你押了'+(state.defeatedPick||bet.oldName||bet.name)+(state.defeatedPick?'，已落败':state.winner?(state.pick===state.winner?'，押中了！':'，未押中'):''):'';
    const outlook=state.winner?'天下一统。遗民可召集旧部复国，地方宗门也可自立。':
      live.length<2?'遗众会在故都复国。待两国重建，天下再度争霸。':
      since?(rest>0?'休养后先争灵脉。':'各国派小队争灵脉，不攻都城。')+
        (since+contestMin)+' 年起，一国占六成灵脉（至少两处）即可攻城。最迟 '+(since+contestMax)+' 年恢复争霸。':
      w.taleById(state.split)?.msg||'点顶部国名查看都城，再点跟拍国主。遇到求援，可以出手相助。';
    info('<div class="roadHero"><span><strong>'+result+'</strong><small>'+date+'</small><small>'+outlook+'</small>'+
      (wager?'<small>'+wager+'</small>':'')+'</span></div>');
    if(predict!==true)btn('五族兴衰 · 天骄与复国',()=>peoples(),'primary').id='folkBook';
    if(predict!==true)btn(state.winner?'挑拨 · 查看属府起兵条件':'挑拨 · 国战与叛乱',()=>clashView.begin()).id='kingdomProvoke';
    const census=w.kingdomReport();
    const canPredict=w.canPredictKingdom();
    for(const s of w.sects.filter(s=>s.folk)){
      const active=live.includes(s),belongs=id=>w.sect(id)?.kingdom===s.id;
      const population=census.find(r=>r.s===s);
      const veins=w.springs.filter(v=>!v.dormant&&belongs(v.owner)).length;
      const enemy=live.filter(t=>w.relation(s.id,t.id)==='交战')
        .map(t=>'与'+t.name+(s.ties[t.id].borderOnly?'争脉':'交战'));
      const status=active?(w.underAttack(s.folk)?'同族御敌 · ':'')+(enemy.join('、')||'休养'):!s.kingdom?'待复国':(s.ruin?'故地归':'隶属')+w.sect(s.kingdom).name;
      btn('<span class="dot" style="color:'+s.color+'">◆</span><span class="nationName">'+s.folk+'族 · '+s.name+
        (s.id===state.pick&&!state.defeatedPick?' ★':'')+'</span><small>'+status+
        (active?'<br>'+population.count+'人 · 修士'+population.cultivators+' · 灵脉'+veins+(s.battleWins?' · 战功'+s.battleWins:''):'')+'</small>',
        ()=>{select(0);center(s);inspect(s)},'row');
      if(predict===true&&canPredict&&active)btn('押'+s.name+' · '+books[s.book].name,()=>pick(s)).dataset.pick=s.id
    }
    if(predict!==true&&canPredict)btn('自愿猜胜负',()=>book(true));
    btn('国界轮廓 · '+(state.borders?'开':'关'),toggle);
    btn('返回地图',close)
  }
  function peoples(){
    show('peoples','五族兴衰');
    info('<p class="folkIntro">同族可立多国，外敌入侵时共同抗敌。无国的族人仍可修炼、开宗与复国。</p>');
    for(const r of w.folkReport()){
      const status=w.underAttack(r.folk)?'共同抗敌':r.status;
      const line=r.countries.length?r.countries.map(s=>s.name).join(' · '):r.people.length?'遗民尚在，可重建家国':'族谱封存，仍有极小机会重现';
      const el=btn('<span><strong>'+r.folk+'族</strong> '+status+'<small>'+line+'</small></span>'+
        '<span>'+r.people.length+' 人 · '+r.countries.length+' 国<small>天骄 '+r.talents.length+' · 仙帝 '+r.emperors.length+'</small></span>',
        ()=>folkPage(r.folk),'row folkSummary');
      el.dataset.folk=r.folk;el.style.setProperty('--folk',trim[r.folk])
    }
    info('<h3>山海纪事</h3>');
    const records=w.saga.history.filter(e=>['兼并','亡国','地方建国','种族复兴','复国','属府自立','种族绝迹','种族重现','共同抗敌','仙帝护族','神选之子'].includes(e.kind)).slice(0,8);
    if(!records.length)info('<small>五族初立，静候山海变迁。</small>');
    for(const e of records)info('<p class="folkEvent"><b>'+e.year+' 年</b>　'+e.msg+'</p>');
    btn('返回五国战况',()=>book())
  }
  function folkPage(folk){
    const r=w.folkReport().find(a=>a.folk===folk);
    show('folkPage',folk+'族 · '+r.status);
    btn('‹ 五族兴衰',peoples);
    info('<div class="roadHero"><span><strong>'+r.people.length+' 位族人 · '+r.countries.length+' 个国家</strong>'+
      '<small>'+r.schools.length+' 座宗门 · '+r.exiles.length+' 名遗民 · '+r.emperors.length+' 位仙帝</small>'+
      '<small>'+(r.extinctSince?'灵历 '+r.extinctSince+' 年绝迹':r.chance>1?'族运式微，诞生奇才与神选之子的机会有所提高':'各国共享本族天骄，不因分国增加名额')+'</small></span></div>');
    for(const s of r.countries)btn(s.name+'<small>'+w.people.filter(p=>p.job?.protectCountry===s.id).length+' 人驰援 · 战功 '+(s.battleWins||0)+'</small>',()=>{center(s);inspect(s)},'row');
    for(const s of w.sects.filter(s=>s.folk===folk&&s.kingdom!==s.id)){
      const data=w.provinceStatus(s);
      btn((s.oldName||s.name)+' · '+(s.ruin?'故土':'属府')+'<small>'+(data?.reason||(!data?'遗民可在此重建':'可起兵自立'))+'</small>',()=>{
        if(data)clashView.begin(s);else{center(s);inspect(s)}
      },'row')
    }
    if(r.schools.length)info('<h3>地方势力</h3>');
    for(const s of r.schools)btn(s.name+'<small>'+((w.localPlan(s)?.reason)||'可建国')+'</small>',()=>local(s),'row');
    info('<h3>天骄与传承</h3><small>神选之子 '+r.chosen.length+' · 修炼奇才 '+r.prodigies.length+' · 天骄 '+r.talents.length+'</small>');
    const named=[...new Set([...r.emperors,...r.chosen,...r.talents,...r.prodigies,...r.people.filter(p=>p.previous)])];
    for(const p of named)personRow(p,w.lifeTags(p).join(' · ')||'护族仙帝');
    if(!named.length)info('<p>尚未出现特殊人物。</p>');
    btn('返回五族兴衰',peoples)
  }
  function local(s){
    const plan=w.localPlan(s);
    if(!plan)return peoples();
    const {crown,leader,folk,locals,fighters,reason,revival}=plan;
    show('localCountry',s.name+' · '+(revival?'复兴':'立国'));
    info('<div class="roadHero"><span><strong>'+folk+'族 · '+(crown?.name||'地方自治')+'</strong><small>本族门人 '+locals+' · 成年修士 '+fighters+'</small></span></div>');
    info('<p>须有本族筑基掌门、八名本族门人，至少两名空闲成年修士随行。掌门与两名门人另建都城，原山门保留并推选继任者。</p>');
    if(reason)info('<p class="warWarn">'+reason+'</p>');
    else info('<p>'+leader.name+'将与'+plan.crew.map(q=>q.name).join('、')+'建都。新国休养十二年，所属村庄随宗门归入新国。</p>');
    const launch=btn(revival?'重建本族国家':'自立建国',()=>{
      const country=w.foundLocal(s,leader);
      if(!country){local(s);note('局势已变化，请重新查看');return}
      save(true);close();center(country);window.refresh()
    },'primary');
    launch.id='foundCountry';launch.disabled=!!reason;
    btn('返回'+folk+'族',()=>folkPage(folk));btn('查看宗门',()=>inspect(s))
  }
  return {draw,entry,menu,book,era,refresh,dismiss,tapLand,peoples,folkPage,local}
})();

;
'use strict';
window.riftView=(()=>{
  const picker=$('#riftPicker'),exit=$('#riftCancel'),guide=$('#riftGuide span'),auto=$('#riftAuto');
  const toolButton=document.createElement('button'),hosts=w.riftTypes();
  toolButton.id='riftTool';toolButton.title='空间裂隙 · 开启异界传送门';
  toolButton.setAttribute('aria-label','空间裂隙');toolButton.setAttribute('aria-controls','riftPicker');
  toolButton.setAttribute('aria-expanded','false');
  $('#zoom').insertBefore(toolButton,$('#zoom #watch'));
  let chosen=null,world=null,marks=[],lordMarks=[];
  const available=()=>!thunderToy.active&&!w.tribes&&!tribeEdition;
  function icon(id,size){
    const el=document.createElement('canvas');
    el.width=el.height=size*2;el.style.width=el.style.height=size+'px';
    const paint=()=>terrainArt.sprite(el.getContext('2d'),id,size,size*2,size*2);
    if(!paint())$('#riftArt').addEventListener('load',paint,{once:true});
    return el
  }
  toolButton.append(icon(11,25),document.createTextNode('裂隙'));
  const hunts=document.createElement('div');
  hunts.id='riftHunts';picker.append(hunts);
  let huntList='';
  function trackLord(q){
    if(!q?.demon||w.person(q.uid)!==q)return;
    cancel();trackPerson(q)
  }
  function refreshHunts(){
    const lords=w.lastRiftLord?w.people.filter(p=>p.demon&&p.hp>0):[];
    const ids=lords.map(p=>p.uid).join(',');
    if(huntList===ids&&w===refreshHunts.owner)return;
    huntList=ids;refreshHunts.owner=w;hunts.replaceChildren();
    for(const p of lords){
      const b=document.createElement('button');
      b.textContent='讨魔令 · '+p.name+'（'+w.realm(p)+'）　追踪';
      b.onclick=()=>trackLord(p);hunts.append(b)
    }
  }
  const buttons=hosts.map(host=>{
    const b=document.createElement('button');b.dataset.rift=host.key;b.style.setProperty('--hue',host.color);
    b.innerHTML='<span><b>'+host.label+' · '+host.name+'</b><small></small></span>';
    b.prepend(icon(host.gate,34));exit.before(b);
    b.onclick=()=>{
      const gate=w.riftGate(host.key);
      if(gate)return inspectGate(gate);
      choose(host)
    };
    return b
  });
  function updateButtons(){
    for(const [i,h] of hosts.entries()){
      const gate=w.riftGate(h.key);
      const text=gate?(gate.flow?w.riftStage(gate).name+' · '+Math.floor(gate.seal)+'%':'已封印 · 查看'):h.guard+'与'+h.pet;
      const label=buttons[i].querySelector('small');
      if(label.textContent!==text)label.textContent=text
    }
  }
  function choose(host){
    chosen=host;
    const exists=w.riftGate(host.key);
    auto.hidden=!!exists;
    guide.textContent=exists?'点传送门可查看、封印或收回':'点陆地开门，异族会分批涌出';
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(hosts[i]===host&&!exists));
    updateButtons()
  }
  function open(){
    if(!available())return;
    select(0);world=w;picker.hidden=false;$('#tip').hidden=true;
    toolButton.setAttribute('aria-expanded','true');canvas.classList.add('using');
    refreshHunts();choose(hosts.find(h=>!w.riftGate(h.key))||hosts[0])
  }
  function cancel(){
    if(!chosen)return;
    chosen=world=null;picker.hidden=true;canvas.classList.remove('using');
    toolButton.setAttribute('aria-expanded','false')
  }
  function place(a){
    if(!chosen)return false;
    if(world!==w||!available()){cancel();return false}
    if(auto.hidden){cancel();return false}
    const {gate,error}=w.openRift(chosen.key,a);
    if(error){guide.textContent=error;return true}
    const host=chosen;
    cancel();center(gate);scale=Math.min(scale,7);
    refresh();save(true);
    note(host.name+'开启 · '+(w.riftFull(gate)?'生灵已满，等待空位':'异族即将穿过裂隙'));
    return true
  }
  // Prefer a short walk to the nearest settlement.
  auto.onclick=()=>{
    let best,score=Infinity;
    const seats=w.kingdoms?w.capitals():w.sects.filter(s=>!s.ruin);
    for(let y=8;y<H-8;y+=5)for(let x=8;x<W-8;x+=5){
      const a={x:x+.5,y:y+.5};
      if(w.riftSiteError(a)||!w.dry(x-5,y)||!w.dry(x+5,y)||!w.dry(x,y-5)||!w.dry(x,y+5))continue;
      const near=seats.length?Math.min(...seats.map(s=>dist(a,s))):40;
      const value=Math.abs(near-28)+Math.hypot(a.x-cx,a.y-cy)*.15;
      if(value<score&&(!seats.length||seats.some(s=>w.reachable(s,a)))){best=a;score=value}
    }
    if(best)place(best);
    else guide.textContent='暂无合适空地，可手动选址或造陆'
  };
  function inspectGate(gate){
    const h=hosts.find(h=>h.key===gate.key);
    center(gate);show('riftGate',h.name,false);focus=gate;following=false;
    info('<div id="riftReadout"><div class="row"><b id="riftStage"></b><span id="riftTime"></span></div>'+
      '<div id="riftState"></div><div class="row"><b id="riftSeal"></b><span id="riftForce"></span></div>'+
      '<progress id="riftBar" max="100" aria-label="封印进度"></progress><div id="riftTeams"></div>'+
      '<small id="riftCount"></small><small id="riftEnergy"></small><small id="riftFate"></small></div>');
    btn('',()=>trackLord(w.person(gate.lordId)),'danger').id='riftChase';
    btn(gate.flow?'封印裂隙':'解除封印',()=>{
      if(!w.setRiftFlow(gate,!gate.flow))return;
      save(true);inspectGate(gate)
    },'primary').id='riftFlow';
    btn('收回传送门',()=>{
      if(!w.closeRift(gate))return;
      close();save(true);note(h.name+'已消散，可重新选址')
    }).id='riftRemove';
    if(window.mapHud?.compact)frameInspector(gate);
    else if(width>620)cx+=125/scale;
    else cy+=height*.15/scale;
    refresh()
  }
  function refresh(){
    toolButton.hidden=!available();
    const count=w.riftGates?.filter(q=>q.flow).length||0;
    const alert=w.lastRiftLord&&w.people.some(p=>p.demon)?'劫':count?String(count):'';
    if(toolButton.dataset.alert!==alert)toolButton.dataset.alert=alert;
    if(chosen&&(world!==w||toolButton.hidden||window.mapHud?.clean))cancel();
    if(chosen){
      refreshHunts();updateButtons();
      if(!!w.riftGate(chosen.key)!==auto.hidden)choose(hosts.find(h=>!w.riftGate(h.key))||chosen)
    }
    if(mode==='riftGate'){
      const g=focus;
      if(!g||w.riftGate(g.key)!==g){close();note('修士合力封印，裂隙已消散');return}
      const wait=Math.max(0,g.next-w.time);
      const state=!g.flow?'已封印':!wait&&w.riftFull(g)?'等待生灵空位':g.left?'第 '+g.wave+' 波 · 正在涌出':
        '第 '+(g.wave+1)+' 波 · '+(wait>16?(wait/16).toFixed(1)+' 年后':'即将到来');
      const stage=w.riftStage(g),next=w.riftNext(g),lord=w.person(g.lordId);
      setReadout('#riftStage',stage.name+' · '+(g.natural?'天生':'召唤'));
      setReadout('#riftTime','开启 '+(g.age/16).toFixed(1)+' 年');
      setReadout('#riftState',state);
      setReadout('#riftSeal','封印 '+(g.flow?Math.floor(g.seal):100)+'%');
      const bar=$('#riftBar');bar.value=g.flow?g.seal:100;
      setReadout('#riftForce','阵力 '+(g.force||0)+(g.disrupt?' − '+g.disrupt:'')+' / '+stage.need);
      const teams=new Set(),saboteurs=new Set();
      for(const p of w.people)if(p.job?.rift===g.key){
        (p.job.role==='steal'?saboteurs:teams).add(w.sect(p.team)?.name||'散修')
      }
      const party=teams.size?'驰援 · '+[...teams].join('、'):'暂无修士驰援';
      setReadout('#riftTeams',g.flow?party+(saboteurs.size?'　破阵 · '+[...saboteurs].join('、'):''):'来路已断，入侵者仍留在人界');
      setReadout('#riftCount','累计抵达 '+g.arrived+'　仍在活动 '+w.riftCount(g)+'　平息 '+g.cleared+' 波');
      setReadout('#riftEnergy','吸收灵气 '+g.qi+'　附近陨落 '+g.deaths+'　侵蚀 '+(g.growth/16).toFixed(1)+' 年');
      setReadout('#riftFate',next?'侵蚀满 '+next+' 年升阶，满 50 年魔尊降临。':lord?'魔尊已入世，封印后仍需讨伐。':g.lordId?'魔尊已伏诛。':'魔尊即将降临，等待生灵空位。');
      $('#riftChase').hidden=!lord;
      if(lord)setReadout('#riftChase','追踪 '+lord.name+' · '+w.realm(lord))
    }
  }
  function formation(a,t){
    if(!a.flow||!a.links?.length)return;
    const radius=7*U;
    g.save();
    for(const id of a.links){
      const p=w.person(id);
      if(!p||p.job?.rift!==a.key||p.job.role==='guard')continue;
      const x=(p.x-a.x)*U,y=(p.y-a.y)*U;
      g.strokeStyle=p.job.role==='steal'?'#ff487c':'#ffed85';
      g.lineWidth=.9;g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
      g.fillStyle=g.strokeStyle;
      const f=(t*.8+id*.73)%1;
      g.fillRect(x*f-1,y*f-1,2,2);
      g.beginPath();g.ellipse(x,y,4,1.5,0,0,Math.PI*2);g.stroke()
    }
    if(!a.force&&!a.disrupt){g.restore();return}
    g.strokeStyle=a.disrupt?'#ff9682':'#ffe375';g.lineWidth=.65;
    g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke();
    g.save();g.rotate(t*.37);
    g.beginPath();
    for(let i=0;i<=8;i++){
      const ang=i*Math.PI*.75;
      g.lineTo(Math.cos(ang)*radius,Math.sin(ang)*radius)
    }
    g.stroke();g.restore();
    if(a.seal>0){
      g.strokeStyle='#fff9bf';g.lineWidth=1.55;g.beginPath();
      g.arc(0,0,radius+2,-Math.PI/2,(a.seal/50-.5)*Math.PI);g.stroke()
    }
    g.restore()
  }
  function afterglow(t){
    const seal=w.lastRiftSeal,lord=w.lastRiftLord;
    if(lord&&w.time-lord.time<18){
      const k=(w.time-lord.time)/18;
      g.save();g.setTransform(dpr,0,0,dpr,0,0);
      g.globalAlpha=.42*(1-k);g.fillStyle='#210d34';g.fillRect(0,0,width,height);g.restore()
    }
    if(!seal||w.time-seal.time>=16)return;
    const f=(w.time-seal.time)/16;
    g.save();g.translate(seal.x*U,seal.y*U);g.globalAlpha=1-f;
    g.fillStyle='#fff9ae';g.strokeStyle='#ffe194';g.lineWidth=1;
    g.beginPath();g.arc(0,0,7*U*(1-f),0,Math.PI*2);g.stroke();
    for(let i=0;i<28;i++){
      const r=U*(2+f*(6+i%7)),a=i*2.4+t*.1;
      g.fillRect(Math.cos(a)*r,Math.sin(a)*r-12*f,1.65,1.65)
    }
    g.restore()
  }
  function draw(t){
    marks.length=lordMarks.length=0;
    afterglow(t);
    function tear(point,h){
      const x=point.x*U,y=point.y*U;
      const surge=point.flow&&point.next>=w.time&&(point.left>0||point.next-w.time<=10);
      const stage=point.stage;
      const size=clamp((38+stage*9)*U/scale,16+stage*3,30+stage*5),lift=Math.sin(t*3+point.x)*1.15;
      g.save();g.translate(x,y);g.imageSmoothingEnabled=true;
      formation(point,t);
      if(!point.flow)g.globalAlpha=.55;
      if(stage>=2&&point.flow){
        g.lineWidth=.85;
        for(let i=0;i<stage;i++){
          const a=Math.PI*2*i/stage+t*.26;
          const dx=Math.cos(a)*size*.65,dy=Math.sin(a)*size*.48;
          g.beginPath();g.moveTo(0,-size*.42);
          for(let k=1;k<7;k++){
            const jag=Math.sin(k*74+i*28+Math.floor(t*8))*size*.085;
            g.lineTo(dx*k/6+jag,dy*k/6-size*.42+jag)
          }
          g.strokeStyle='#551a46';g.lineWidth=1.6;g.stroke();
          g.strokeStyle=stage>=3?'#ff5144':h.color;g.lineWidth=.7;g.stroke()
        }
      }
      if(surge){
        const pulse=t*1.4%1;
        g.save();g.globalAlpha=(1-pulse)*.9;g.strokeStyle=h.color;g.lineWidth=1.5;
        g.beginPath();g.ellipse(0,1,size*(.38+pulse*.44),size*(.11+pulse*.23),0,0,Math.PI*2);g.stroke();
        g.restore()
      }
      g.strokeStyle=h.color;g.lineWidth=1;g.beginPath();g.ellipse(0,1,size*.38,size*.11,0,0,Math.PI*2);g.stroke();
      const born=w.person(point.lordId)?.demon?.born;
      const shake=born!=null&&w.time-born<12?Math.sin(t*32)*1.4:0;
      terrainArt.sprite(g,h.gate,shake,1+lift,size);
      for(let i=0;point.flow&&i<(surge?15:5);i++){
        const f=(t*.44+i*.37)%1;
        g.fillStyle=i%2?h.color:'#fffad2';
        g.fillRect(Math.round(Math.sin(i*3.8+t)*size*.31),-f*size,1.1,1.6)
      }
      if(!point.flow){
        g.globalAlpha=1;g.fillStyle='#ffe99a';
        g.fillRect(-2,-size*.62,4,size*.32);g.fillStyle='#b4352c';
        g.fillRect(-1,-size*.57,2,2);g.fillRect(-.5,-size*.5,1,3)
      }
      g.restore();
      const length=size*scale/U;
      marks.push({x:X(point.x),y:Y(point.y)-length*.47,length,point})
    }
    for(const gate of w.riftGates||[])tear(gate,hosts.find(h=>h.key===gate.key))
  }
  function lordFigure(p,x,y,t,moving,stroke){
    const color=p.riftOrigin==='ember'?'#ff7754':'#c886ff';
    g.save();g.translate(x,y);
    g.strokeStyle=color;g.lineWidth=.8;
    for(let i=0;i<2;i++){
      g.beginPath();g.ellipse(0,0,9+i*2,2+i,0,t+i*3,t+i*3+4.8);g.stroke()
    }
    g.scale(1.48,1.48);figure(g,p,0,0,color,t,moving,stroke);
    g.restore()
  }
  function lordLabels(){
    if(!w.lastRiftLord||window.mapHud?.clean)return;
    g.save();g.font='bold 13px "Microsoft YaHei",sans-serif';
    for(const p of w.people)if(p.demon){
      const x=X(p.x),y=Y(p.y)-scale*27/U-13;
      if(x<0||y<8||x>width||y>height)continue;
      const text=p.name+' · '+w.realm(p),len=g.measureText(text).width+16;
      lordMarks.push({x,y,half:len/2,p});
      g.fillStyle='#310f28ed';g.strokeStyle='#ff9266';g.lineWidth=1.3;
      drawLabelBox(g,x-len/2,y-11,len,22,5);
      g.fillStyle='#ffe5b2';g.fillText(text,x,y);
      g.fillStyle='#ff7754';g.fillRect(x-len/2+5,y+9,(len-10)*p.hp/100,2)
    }
    g.restore()
  }
  function coversLord(x,y,half){
    return lordMarks.some(m=>Math.abs(m.x-x)<m.half+half&&Math.abs(m.y-y)<30)
  }
  function hit(x,y){
    for(const m of lordMarks)if(Math.abs(m.x-x)<m.half&&Math.abs(m.y-y)<13&&w.person(m.p.uid)===m.p){
      inspect(m.p);return true
    }
    if(w.lastRiftLord)for(const p of w.people)if(p.demon&&Math.abs(x-X(p.x))<Math.max(16,scale*9/U)&&
      y>=Y(p.y)-scale*27/U-25&&y<=Y(p.y)+4){inspect(p);return true}
    for(const m of marks){
      if(Math.abs(m.x-x)>Math.max(11,m.length*.28)||Math.abs(m.y-y)>m.length*.53)continue;
      if(w.riftGate(m.point.key)!==m.point)continue;
      inspectGate(m.point);
      return true
    }
    return false
  }
  exit.onclick=cancel;toolButton.onclick=()=>chosen?cancel():open();
  refresh();
  return {open,cancel,available,place,refresh,draw,hit,lordFigure,lordLabels,coversLord}
})();

;
'use strict';
// Screen-space staging for real changes in the world. All clocks, poses,
// particles and audio handles below are disposable presentation state.
window.mandateFx=(()=>{
  const hall=$('#firmament'),actors=$('#avatars'),pi=Math.PI,tau=pi*2;
  const sin=Math.sin,cos=Math.cos,unit=x=>Math.max(0,Math.min(x,1));
  const ease=x=>1-(1-unit(x))**3;
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const garden=['#70ffdc','#ff622e','#b679ff','#ffc952'];
  const prism=['#55eaff','#ffa334','#cb63ff','#45ffab'];
  // Pixel bounds and foot pivots on the original 1448 x 1086 atlas.
  // Unequal silhouettes overhang the nominal cells, especially weapon tips.
  const frames=[
    [0,0,340,370,201],[383,0,692,366,570],[715,0,1075,366,920],[1094,0,1447,367,1290],
    [0,380,410,667,166,[0,380,320,380,320,449,410,455,410,496,335,516,329,667,0,667]],
    [355,379,730,668,535,[450,379,730,379,730,668,355,668,355,537,413,503,413,452]],
    [702,380,1096,668,904,[740,380,1082,380,1082,448,1095,460,1080,535,1080,668,702,668,702,538,738,500]],
    [1074,374,1448,670,1255,[1145,374,1448,374,1448,670,1100,670,1082,552,1097,455]],
    [0,674,390,1074,185,[0,674,318,674,353,826,390,934,356,968,340,1074,0,1074]],
    [338,673,730,1084,513,[353,760,504,675,720,675,720,874,673,988,692,1084,338,1084,354,988,390,939]],
    [672,675,1066,1075,899,[720,675,1066,675,1066,1075,696,1075,672,995,730,840]],
    [1067,723,1448,1048,1261]
  ];
  function sprite(c,i,x,y,h,left=false){
    if(!actors.naturalWidth)return false;
    const [l,t,r,b,p,poly]=frames[i],factor=h/(b-t);
    c.save();c.translate(x,y);c.scale(left?-factor:factor,factor);c.translate(-p,-b);
    if(poly){
      c.beginPath();c.moveTo(poly[0],poly[1]);
      for(let k=2;k<poly.length;k+=2)c.lineTo(poly[k],poly[k+1]);
      c.closePath();c.clip()
    }
    c.imageSmoothingEnabled=true;
    c.drawImage(actors,l,t,r-l,b-t,l,t,r-l,b-t);c.restore();return true
  }
  function backdrop(c,k,x,y,ww,hh,offset=.46){
    if(!hall.naturalWidth){c.fillStyle='#15333b';c.fillRect(x,y,ww,hh);return}
    const side=hall.naturalWidth/2,edge=2,span=side-edge*2;
    const scale=ww/hh,sw=Math.min(1,scale)*span,sh=Math.min(1,1.58/scale)*span;
    const sx=(k%2)*side+edge+(span-sw)*.5,sy=(k>>1)*side+edge+(span-sh)*offset;
    c.imageSmoothingEnabled=true;
    c.drawImage(hall,sx,sy,sw,sh,x,y,ww,hh)
  }
  function glow(c,x,y,r,color,alpha){
    if(r<.1||alpha<=0)return;
    const v=c.createRadialGradient(x,y,0,x,y,r);
    v.addColorStop(0,color);v.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=alpha;c.fillStyle=v;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
  }
  function fade(c,x,y,w,h,from,to){
    if(h<1)return;
    const lg=c.createLinearGradient(x,y,x,y+h);
    lg.addColorStop(0,from);lg.addColorStop(1,to);c.fillStyle=lg;c.fillRect(x,y,w,h)
  }
  function portrait(c,p,style){
    c.save();const W=c.canvas.width,H=c.canvas.height;
    c.clearRect(0,0,W,H);
    backdrop(c,0,0,0,W,H,.28);
    fade(c,0,0,W,H,'#0e183200','#061823ee');
    glow(c,W*.7,H*.48,H*.86,prism[style],.55);
    dial(c,W*.71,H*.56,H*.54,1,0,prism[style],.68);
    sprite(c,style,W*.735,H*1.09,H*1.08);
    if(p){
      c.save();c.translate(W*.233,H*.93);c.scale(H*.037,H*.037);
      figure(c,{...p,left:false,job:null},0,0,'#fff7d4',0);c.restore()
    }
    c.restore()
  }
  function icon(c,i){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);
    sprite(c,i,c.canvas.width*.53,c.canvas.height*1.65,c.canvas.height*1.56)
  }
  function gateImage(c,i){
    const W=c.canvas.width,H=c.canvas.height;
    backdrop(c,i+1,0,0,W,H,.08);
    const v=c.createLinearGradient(0,0,W,0);
    v.addColorStop(0,'#091c26fa');v.addColorStop(.62,'#091c26bb');v.addColorStop(1,'#201b3800');
    c.fillStyle=v;c.fillRect(0,0,W,H);
    sprite(c,i+8,W-H*.64,H*1.27,H*1.28,true)
  }
  // A single pre-built compass path. Spins use the path directly instead of
  // allocating scores of new shapes for each pulse and each participant.
  const compass=new Path2D();
  for(const r of [100,96,80,76,53]){
    compass.moveTo(r,0);compass.arc(0,0,r,0,tau)
  }
  for(let k=0;k<64;k++){
    const a=tau*k/64,u=cos(a),v=sin(a),r=k%8?90:80;
    compass.moveTo(r*u,r*v);compass.lineTo(96*u,96*v);
    if(k%8)continue;
    compass.moveTo(103*u,103*v);
    compass.lineTo(86*u-6*v,86*v+6*u);compass.lineTo(67*u,67*v);
    compass.lineTo(86*u+6*v,86*v-6*u);compass.closePath();
    compass.moveTo(76*u,76*v);
    compass.lineTo(76*cos(a+pi*.75),76*sin(a+pi*.75))
  }
  const sword=new Path2D('M0 -1 L.078 -.705 L.036 -.13 L.18 -.22 L.115 -.079 L.035 -.05 L.035 .12 L0 .19 L-.035 .12 L-.035 -.05 L-.115 -.079 L-.18 -.22 L-.036 -.13 L-.078 -.705 Z');
  function blade(c,x,y,length,angle,tint){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(length,length);
    c.fillStyle=tint;c.fill(sword);
    c.beginPath();c.moveTo(0,-1);c.lineTo(.07,-.7);c.lineTo(.02,-.14);c.lineTo(-.03,-.11);c.closePath();
    c.fillStyle='#fffce5';c.fill();
    c.fillStyle='#f7ae41';c.fillRect(-.115,-.145,.23,.04);
    c.restore()
  }
  function dial(c,x,y,r,flat,angle,color,alpha=1){
    if(r<1)return;
    c.save();c.globalAlpha*=alpha;
    c.translate(x,y);c.scale(.01*r,.01*r*flat);c.rotate(angle);
    c.strokeStyle=color;c.lineWidth=flat<.6?1.8:.92;c.stroke(compass);
    c.fillStyle='#fff6b5';
    for(let i=0;i<8;i++){c.rotate(pi/4);c.fillRect(84,-2.3,4.6,4.6)}
    c.restore()
  }
  function halo(c,x,y,p,t){
    const col=prism[w.styleOf(p)],r=7+p.rank*.27;
    c.save();
    glow(c,x,y-8,r*1.45,col,.54);
    dial(c,x,y,r,.34,t*.6,'#ffdd7e',.96);
    if(p.rank>=5&&scale>3){
      dial(c,x,y-9,r,1,-t*.34,p.rank===20?'#ffe69c':col,.9);
      for(let i=-1;i<=1;i++)blade(c,x+(r+1)*i,y-7+sin(t*3+i),5.8,i*.49,col)
    }
    c.restore()
  }
  function star(c,x,y,r,color='#fff8c9'){
    c.fillStyle=color;c.beginPath();
    c.moveTo(x,y-r);c.lineTo(x+r*.18,y-r*.16);c.lineTo(x+r*.68,y);
    c.lineTo(x+r*.18,y+r*.16);c.lineTo(x,y+r);c.lineTo(x-r*.18,y+r*.16);
    c.lineTo(x-r*.68,y);c.lineTo(x-r*.18,y-r*.16);c.fill()
  }
  // Deterministic streaks and forked bolts. No calls to the world's RNG.
  function shock(c,x,y,r,progress,color,dir=1){
    if(progress<0||progress>1)return;
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    c.globalAlpha*=1-progress;
    for(let k=0;k<24;k++){
      const a=2.4*k+.83,L=r*(.62+.31*sin(k*1.37)),s=progress**.62;
      const dx=cos(a)*L,dy=sin(a)*L;
      c.fillStyle=k%3?color:'#ffde97';
      c.beginPath();c.moveTo(dx*s,dy*s);
      c.lineTo(dx*s*.67-1.6*sin(a),dy*s*.67+1.6*cos(a));
      c.lineTo(dx*s*.45,dy*s*.45);c.lineTo(dx*s*.67+1.6*sin(a),dy*s*.67-1.6*cos(a));c.fill()
    }
    c.lineWidth=2.4*(1-progress)+.7;c.strokeStyle=color;
    c.beginPath();c.ellipse(0,0,r*progress*.55,r*progress*.75,dir*.28,0,tau);c.stroke();
    glow(c,0,0,r*.36,color,Math.max(0,.58-1.9*progress));
    star(c,0,0,r*Math.max(0,.17-.52*progress));c.restore()
  }
  function bolt(c,x,y,tx,ty,color,scale,k){
    const segments=13,path=new Path2D();path.moveTo(x,y);
    for(let n=1;n<=segments;n++){
      const f=n/segments,jump=sin(f*pi)*scale;
      const xx=x+(tx-x)*f+sin(k+3.45*n)*jump,yy=y+(ty-y)*f+cos(k+n)*jump*.31;
      path.lineTo(xx,yy);
      if(n===5||n===9){
        path.lineTo(xx+jump*.7,yy+jump*1.18);path.lineTo(xx+jump*.3,yy+jump*1.96);
        path.lineTo(xx+jump*1.53,yy+jump*3.15);path.moveTo(xx,yy)
      }
    }
    c.save();c.lineJoin='round';c.globalCompositeOperation='lighter';
    for(const [line,opacity,paint] of [[.92,.16,color],[.4,.68,color],[.105,1,'#fffefa']]){
      c.save();c.lineWidth=Math.max(.9,scale*line);c.globalAlpha*=opacity;c.strokeStyle=paint;c.stroke(path);c.restore()
    }
    c.restore()
  }
  function aura(c,x,y,s,rank,style,t,senior=false){
    if(rank<1)return;
    const col=senior?['#ffa439','#ef83ff','#ffba5e','#ff6837'][style]:prism[style];
    const tone=rank===20?'#ffda71':col,R=s*(rank===20?.695:rank>=10?.615:.56);
    c.save();
    glow(c,x,y-s*.51,R*1.7,col,.46);
    dial(c,x,y+s*.03,R*1.15,.26,t*.39,tone,.84);
    if(rank>=5){
      glow(c,x,y-s*.55,R*1.24,'#091535',.84);
      dial(c,x,y-s*.545,R,1,-t*.15,col,.85)
    }
    if(rank>=10){
      const n=rank===20?11:rank>=16?9:7;
      for(let k=0;k<n;k++){
        const a=(k/(n-1)-.5)*pi*1.23,len=s*(.235+.046*sin(t*2+k)+(k===n>>1?.075:0));
        const dx=x+sin(a)*R*.855,dy=y-s*.512-cos(a)*R*.85;
        glow(c,dx,dy,len*.46,col,.56);
        if(style===0&&!senior)blade(c,dx,dy,len,a,k%2?tone:col);
        else if(style===2){
          const u=len*(.26+.087*sin(t*4.9+k));
          glow(c,dx,dy,u*2,'#5a1e99',.95);
          star(c,dx,dy,u,'#f1bdff')
        }else{
          c.save();c.translate(dx,dy);c.rotate(a);
          c.fillStyle=k%2?col:tone;
          c.beginPath();c.moveTo(0,-len);c.lineTo(-len*.16,-len*.32);
          c.lineTo(style===3?len*.22:0,0);c.lineTo(len*.16,-len*.46);
          c.closePath();c.fill();
          star(c,0,-len*.4,len*.14);c.restore()
        }
      }
    }
    c.globalCompositeOperation='lighter';
    for(let k=0;k<(rank>=10?26:11);k++){
      const u=(k*.361+t*.4)%1,a=k*2.37+.35*t;
      const xx=x+cos(a)*R*(.55+u*.5),yy=y-u*s*1.45+sin(a)*s*.12;
      star(c,xx,yy,s*.035*sin(u*pi),k%2?tone:col)
    }
    c.restore()
  }
  function ascension(c,x,y,h,kind,a,t,rank,style){
    const fire=rank===15,col=kind==='rain'?'#ffcb45':kind==='trial'?(fire?'#ff6f26':rank===19?'#ffcd50':'#a68dff'):rank===20?'#ffda69':prism[style];
    const motion=lowMotion.matches;
    const active=kind==='trial',v=active?1:unit(1-a);
    c.save();
    if(active){
      fade(c,0,0,width,height,fire?'#56111cdb':'#130b34dd','#1c163722');
      const q=(t*4)%1;
      glow(c,x,y-h*.99,h*1.1,col,.4);
      if(!motion)for(let k=-1;k<=1;k++){
        c.save();c.globalAlpha=.84-q*.48;
        bolt(c,x+k*h*1.26+sin(t*10+k)*h*.2,0,x+k*h*.71,y-h*.1,col,h*.14,Math.floor(t*9)+k);
        c.restore()
      }
      dial(c,x,y-h*1.4,h*1.16,.19,-t*.7,col);
      shock(c,x,y,h*1.62,q,col)
    }else{
      c.globalAlpha*=v;
      c.globalCompositeOperation='lighter';
      const span=h*(.38+ease(a)*.8);
      const beam=c.createLinearGradient(x-span,0,x+span,0);
      for(const [at,opacity] of [[0,'00'],[.32,'35'],[.5,'c0'],[.68,'35'],[1,'00']])beam.addColorStop(at,col+opacity);
      c.fillStyle=beam;c.fillRect(x-span,0,span*2,y);
      for(let k=0;k<28;k++){
        const u=(t*1.4+k*.141)%1,dx=x+sin(k*2.59)*span*1.25;
        const yy=y-(kind==='rain'?1-u:u)*y;
        c.fillStyle=k%2?col:'#fffeda';
        c.fillRect(dx,yy,1.6+k%3,h*(.13+u*.2));star(c,dx,yy,h*.065,col)
      }
      shock(c,x,y-h*.46,h*1.7,a,col);
      dial(c,x,y-h*.01,h*(.2+1.65*ease(a)),.27,t,col,1-a)
    }
    c.restore()
  }
  function ribbon(c,x,y,xx,yy,arc,width,color){
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo((x+xx)*.5,(y+yy)*.5+arc,xx,yy);
    c.quadraticCurveTo((x+xx)*.5,(y+yy)*.5+arc+width,x,y);
    c.fillStyle=color;c.fill()
  }
  // One stroke covers a group hit. Damage and the death flag are aggregated
  // from the recorded targets of that stroke, never inferred from its color.
  function strike(c,fx,x,y,xx,yy,h,a){
    if(a>=1||a<0)return;
    const u=unit(a*2.45),v=ease(u),dir=x<xx?1:-1;
    const style=fx.style||0,col=fx.special?prism[style]:fx.boss?garden[fx.boss]:prism[style];
    const middle=y-h*.52,end=yy-h*.49,large=fx.special||fx.boss||fx.surge;
    c.save();c.globalAlpha*=unit((1-a)*2.1);
    if(fx.heal&&!fx.damage){
      glow(c,x,middle,h,'#5affa5',.76);
      dial(c,x,y-h*a,h*.58,.27,3*a,'#b0ffe6');
      c.restore();return
    }
    if(style===0){
      if(large){
        const n=fx.surge?17:9;
        for(let k=0;k<n;k++){
          const offset=(k-(n-1)*.5)/n;
          const sx=x+h*.5*dir,sy=middle+offset*h*2.6;
          const ex=xx+sin(k)*.09*h,ey=end+cos(k)*.18*h;
          const f=ease((a-.014*(k%6))*2.4);
          const tx=sx+(ex-sx)*f,ty=sy+(ey-sy)*f;
          if(f<.02)continue;
          c.save();c.globalAlpha*=unit(1.4-a*1.75);c.globalCompositeOperation='lighter';
          ribbon(c,sx,sy,tx,ty,-.2*h,h*.072,col);
          c.restore();
          blade(c,tx,ty,h*.45,Math.atan2(ey-sy,ex-sx)+pi/2,'#8cfeff')
        }
      }
      if(/雷/.test(fx.name)||fx.boss===3){
        bolt(c,xx+h*.34,0,xx,end,col,h*.13,Math.round(a*11))
      }else{
        c.globalCompositeOperation='lighter';
        ribbon(c,x,middle,x+(xx-x)*v,end,-h*.47,h*.19,col);
        ribbon(c,x,middle,x+(xx-x)*v,end,-h*.42,h*.064,'#fff7c8')
      }
    }else if(style===1){
      const dx=x+(xx-x)*v;
      c.globalCompositeOperation='lighter';
      for(let i=-3;i<=3;i++){
        const dy=end+i*h*.073;
        ribbon(c,x-dir*h*.3,dy,dx,dy,i*h*.14,h*.065,col)
      }
      glow(c,dx,end,h*.53,col,.64);
      dial(c,dx,end,h*.39,1,-a*pi,col);
      if(large){
        c.beginPath();c.moveTo(xx-h*1.5,yy);c.lineTo(xx+h*1.5,yy);
        for(let k=12;k>=0;k--)c.lineTo(xx+(k-6)*h*.25,yy-(k%2?.09:.56)*h*sin(a*pi));
        c.fillStyle='#ffaa4288';c.fill()
      }
    }else if(style===2){
      c.globalCompositeOperation='lighter';
      for(let k=-2;k<=2;k++){
        const loop=(k+2)*1.33+tau*a;
        ribbon(c,xx,end,x,middle,sin(loop)*h*.88,h*.06,k%2?col:'#6cc9fe');
        const v=(a*1.7+k+3)%1;
        star(c,xx+(x-xx)*v,end+(middle-end)*v+sin(loop)*h*.4*sin(v*pi),h*.092,'#f4cfff')
      }
      c.globalCompositeOperation='source-over';
      glow(c,xx,end,h*.85,'#4c0e78',.9);
      dial(c,xx,end,h*.52,1,-a*6,col);
      glow(c,xx,end,h*.32,'#05071b',.64)
    }else{
      if(large){
        c.save();c.globalAlpha*=.76*(1-.6*a);
        sprite(c,11,x+(xx-x)*v*.77,y-h*.13-h*.32*sin(pi*v),h*1.04,dir===-1);c.restore()
      }
      c.globalCompositeOperation='lighter';
      for(let k=-1;k<=1;k++){
        const dx=xx+k*h*.18;
        ribbon(c,dx+h*.35*dir,end-h*.7,dx-h*.28*dir,end+h*.5,h*.4,h*.19,col);
        ribbon(c,dx+h*.35*dir,end-h*.7,dx-h*.28*dir,end+h*.5,h*.41,h*.08,'#fffbe0')
      }
    }
    shock(c,xx,end,h*(large?1.38:.85),unit((a-.18)*1.22),col,dir);
    c.restore()
  }
  function onMap(f){
    const x=X(f.x),y=Y(f.y),xx=X(f.tx),yy=Y(f.ty);
    if(Math.abs(xx-width*.5)>width*.5+80||Math.abs(yy-height*.5)>height*.5+80)return;
    const h=clamp(scale*5,19,92);
    strike(g,{style:f.style,special:true},x,y,xx,yy,h,f.t/.68)
  }
  return {sprite,backdrop,portrait,icon,gateImage,halo,onMap,glow,dial,star,fade,ascension,aura,strike,shock,prism,garden}
})();

;
'use strict';
// The HUD observes the existing world. No separate actors, attack rolls,
// alternate backdrop or arena camera. News and hits are read-only snapshots.
window.skyStage=(()=>{
  let ring,lastHit,ending,stamp=0,previous,signal=0;
  let nextSound=0,noiseBuffer;
  // Synthetic one-shots through the same audio context and mute switch as the map.
  function soundFx(k){
    if(!sound||!ac||ac.state!=='running'||document.hidden)return;
    try{
      const now=ac.currentTime;
      if(now<nextSound&&k!=='crown'&&k!=='fall')return;
      nextSound=now+.11;
      const big=['crown','cut','win','fall','gate'].includes(k);
      const thud=k==='thunder'||k==='fall'||k==='gate'||k==='cut';
      if(!noiseBuffer){
        noiseBuffer=ac.createBuffer(1,Math.round(ac.sampleRate*.68),ac.sampleRate);
        const b=noiseBuffer.getChannelData(0),r=randomStream(0x1845);
        for(let i=0;i<b.length;i++)b[i]=r()*2-1
      }
      function envelope(node,delay,peak,duration){
        const gain=ac.createGain(),at=now+delay;
        gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(peak,at+.015);
        gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
        node.connect(gain);gain.connect(ac.destination)
      }
      const hiss=ac.createBufferSource(),filter=ac.createBiquadFilter();
      hiss.buffer=noiseBuffer;hiss.connect(filter);filter.type='bandpass';filter.Q.value=.7;
      filter.frequency.setValueAtTime(thud?1450:4400,now);
      filter.frequency.exponentialRampToValueAtTime(thud?95:470,now+(big?.48:.2));
      envelope(filter,0,big?.2:.055,big?.65:.24);hiss.start(now);hiss.stop(now+.67);
      const body=ac.createOscillator(),start=thud?178:k==='hit'?315:k==='rain'?670:930;
      body.type='sine';body.frequency.setValueAtTime(start,now);
      body.frequency.exponentialRampToValueAtTime(thud?38:k==='hit'?65:start*1.24,now+(big?.56:.27));
      envelope(body,0,thud?.125:.042,big?.87:.33);body.start(now);body.stop(now+.9)
    }catch{}
  }
  function reset(){ring=lastHit=ending=previous=null;stamp=signal=nextSound=0}
  function observe(first=false){
    const d=w.mandate;
    if(!d)return false;
    const r=SkyGates.same(w.rival?.chosen,d)?w.rival:null;
    if(r&&r!==ring){
      ring=r;ending=lastHit=null;stamp=0;
      if(!first)soundFx('gate')
    }
    if(ring?.sequence&&ring.sequence!==stamp){
      const hit=ring.hits[0];lastHit={...hit};
      for(const h of ring.hits){
        if(h===hit||h.seq<=stamp||h.uid!==hit.uid||h.at!==hit.at||h.name!==hit.name)continue;
        lastHit.damage+=h.damage||0
      }
      signal=.33;stamp=ring.sequence;
      if(!first)soundFx(hit.fatal?'fall':'hit')
    }
    if(ring?.end!=null&&ending!==ring){
      ending=ring;
      if(!first)soundFx(ring.won===ring.chosen.side?'win':'fall')
    }
    if(!first&&previous&&d.rank!==previous.rank)soundFx(d.rank===20?'crown':'rank');
    previous={rank:d.rank};
    return !!ending||!!d.end
  }
  function resume(){reset();observe(true)}
  function draw(dt){if(!paused)signal=Math.max(0,signal-dt)}
  return {reset,observe,resume,draw,get ring(){return ring},get lastHit(){return lastHit},
    get ending(){return ending},get striking(){return signal>0}}
})();

;
'use strict';
// One HUD and a small stack of cached pages. Only the top page accepts input.
// Pages suspend the simulation without touching the user's pause setting.
window.mandateView=(()=>{
  const stage=$('#fateStage'),pages=$('#fatePages'),trigger=$('#destiny');
  const stack=[],registry=new Map(),drafts=new WeakMap(),underlay=[];
  let locked=true,owner,viewBox,selected,path,confirm,newsHidden=false,lastKey='',preFocus=null,ledgerTab='life';
  const top=()=>stack[stack.length-1];
  const active=()=>owner===w;
  const session=()=>active()&&!stage.hidden;
  const me=()=>w.chosenOne();
  const result=()=>!!(skyStage.ending&&!w.mandate?.expedition||w.mandate?.end);
  const blocked=()=>active()&&!!top();
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);node.className=cls;
    if(text!=null)node.textContent=text;return node
  };
  const set=(id,value)=>{
    const node=$('#'+id),s=String(value);
    if(node.textContent!==s)node.textContent=s
  };
  const bar=(id,pct)=>{
    const node=$('#'+id),value=clamp(pct,0,1).toFixed(4);
    if(node.style.getPropertyValue('--fill')!==value)node.style.setProperty('--fill',value)
  };
  const show=(id,visible)=>{
    const node=$('#'+id);
    if(node.hidden===!!visible)node.hidden=!visible
  };
  const html=(name,title,content,foot='',backdrop=true)=>{
    const cover=el('div','fateCover');cover.hidden=true;cover.id='fate-'+name;
    cover.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="title-'+name+'" class="bar fatePaper">'+
      '<div class="fateHeading"><h2 id="title-'+name+'">'+title+'</h2><button type="button" data-back aria-label="关闭">×</button></div>'+
      '<div class="fateScroll">'+content+'</div>'+(foot?'<div class="fateFoot">'+foot+'</div>':'')+'</div>';
    pages.append(cover);
    const row={name,cover,backdrop,scroll:cover.querySelector('.fateScroll')};
    registry.set(name,row);
    cover.onclick=e=>{
      if(top()!==row)return;
      if(e.target.closest('[data-back]')||e.target===cover&&backdrop)back()
    }
  };
  function push(name){
    const row=registry.get(name);
    if(!row||top()===row)return;
    row.restore=document.activeElement;
    if(top())top().cover.inert=true;
    stage.inert=true;
    stack.push(row);pages.hidden=false;row.cover.hidden=false;row.cover.inert=false;
    pages.append(row.cover);row.scroll.scrollTop=0;
    row.cover.querySelector('[data-back]').focus({preventScroll:true})
  }
  function pop(restore=true){
    const row=stack.pop();if(!row)return;
    row.cover.hidden=true;row.cover.inert=true;
    if(top())top().cover.inert=false;
    else{pages.hidden=true;stage.inert=false}
    if(restore&&row.restore?.isConnected)row.restore.focus({preventScroll:true});
    row.restore=null
  }
  function back(){
    if(!owner)return false;
    if(top()){
      if(top().name==='choose')rememberName();
      pop();
      if(!top()&&stage.hidden)leave()
    }else leave();
    return true
  }
  function dismiss(){
    while(stack.length)pop(false)
  }
  function leave(){
    if(!owner)return;
    dismiss();stage.hidden=pages.hidden=true;
    document.body.classList.remove('onFate');
    for(const node of underlay)node.inert=false;
    underlay.length=0;
    for(const name of ['fateRows','fateKin','fatePast','fateSuggest','fateBiography','fateOldLinks'])$('#'+name).replaceChildren();
    stage.remove();pages.remove();
    skyStage.reset();owner=selected=confirm=candidate=reminder=null;lastKey='';viewBox=null;
    preFocus?.focus?.({preventScroll:true});preFocus=null;
    mapLife.invalidate()
  }
  function open(p){
    if(p&&!w.destined(p)&&message(w.mandateReason(p)))return;
    const before=document.activeElement;
    if(!active()){
      select(0);fingers.clear();moved=true;
      preFocus=before?.isConnected?before:trigger;
      owner=w;$('#tip').hidden=true;
      $('#hud').append(stage,pages);
      for(const node of $('#hud').children){
        if(node!==pages&&node!==stage&&node.id!=='tip'&&!node.inert){underlay.push(node);node.inert=true}
      }
      document.body.classList.add('onFate')
    }
    if(p&&!w.destined(p))return choose(p);
    if(!w.mandate||w.mandate.end&&!w.mandate.fall)return choose();
    enter()
  }
  function enter(){
    dismiss();reminder=null;stage.hidden=false;viewBox=null;locked=true;$('#fateFollow').hidden=true;
    skyStage.reset();skyStage.observe(true);lastKey='';
    sync();$('#fateRecord').focus({preventScroll:true})
  }
  function message(error){
    if(!error)return false;
    note(error);return true
  }
  function launch(key,args){
    if(message(w.mandateCommand(key,args)))return;
    if(key==='choose'){drafts.delete(selected);selected=null}
    tone(375);paused=false;dtSum=0;
    enter();refresh()
  }
  stage.innerHTML=
    '<div id="fateBar">'+
      '<button id="fateRecord" title="本世经历与历代传承"><span class="fateSeal">命</span><span><b id="fateName"></b><small id="fateSeason"></small></span><em>列传 ›</em></button>'+
      '<div id="fateBadge" aria-label="三界战绩">'+skyGates.map(g=>'<span>'+g.name[0]+'</span>').join('')+'</div>'+
      '<button id="fatePause"></button><button id="fateExit" title="收起观战，战斗仍会继续">收起</button>'+
    '</div><div id="fateArena"><button id="fateFollow" hidden>追看天命</button><button id="fateNews" hidden></button></div>'+
    '<div id="fateDeck" class="bar">'+
      '<div id="fatePath"><div id="fateSteps">'+[0,5,10,15,20].map(n=>'<span data-rank="'+n+'">'+ranks[n]+'</span>').join('')+'</div>'+
      '<div class="fateNumbers"><b id="fateStatus"></b><span id="fatePower"></span></div>'+
      '<div class="fateMeter"><div id="fateProgress"></div></div>'+
      '<small id="fateDesc"></small></div>'+
      '<div id="fateBattle" hidden><div class="fateDuel">'+[0,1].map(i=>
        '<div><b id="fateSide'+i+'"></b><div class="fateMeter"><div id="fateHealth'+i+'"></div></div><small id="fateVital'+i+'"></small></div>'
      ).join('')+'</div><b id="fateMove"></b><small id="fateNext"></small></div>'+
      '<div id="fateDeath" hidden><b id="fateLost"></b><small id="fateAshes"></small></div>'+
      '<div class="fateOptions" id="fateManage">'+
        '<button id="fateRain">帝流浆</button><button id="fateRival">约战</button><button id="fateGates" class="born">破界</button>'+
      '</div><div class="fateOptions" id="fateAfter" hidden>'+
        '<button id="fateReport">战报</button><button id="fateRest">休养</button><button id="fateContinue" class="born">再战</button>'+
      '</div><div class="fateOptions" id="fateLegacy" hidden>'+
        '<button id="fateRemains">遗迹</button><button id="fateRepick">另选</button><button id="fateRelay" class="born">传人接续</button>'+
      '</div><button id="fateStop" hidden>止于本战</button>'+
    '</div>';
  html('choose','天命所归',
    '<div class="fatePortrait"><canvas id="fatePortrait" width="820" height="300"></canvas><div id="fateBefore"></div><div id="fateBeyond"></div></div>'+
    '<div class="fateLine"><input id="fateNewName" type="text" maxlength="8" autocomplete="off" aria-label="为主角改名"><button id="fateRoster">众生册 ›</button></div>'+
    '<div id="fateSuggest" class="fateOptions"></div>'+
    '<div class="fateLabel">择一道修行</div><div id="fateStyles">'+mandateCuts.map((a,i)=>
      '<button data-style="'+i+'" style="--a:'+a.color+'"><canvas width="132" height="96"></canvas><b>'+['剑修','体修','魂修','妖修'][i]+'</b><small>'+a.name+'</small></button>').join('')+'</div>'+
    '<div id="fateTrait"></div><small id="fateGift"></small>',
    '<button class="born" id="fatePick">赐下天命</button><small id="fateRisk"></small>',false);
  html('roster','众生册',
    '<input id="fateSearch" placeholder="姓名、境界或宗门" aria-label="搜索众生"><div id="fateRows"></div>');
  html('gates','破界征天',
    '<div id="fatePortal"></div><div id="fateDoors">'+skyGates.map((g,i)=>
      '<button class="fateDoor" data-fate-gate="'+i+'"><canvas width="860" height="186"></canvas><span><b>'+g.name+'</b><small></small><em></em></span></button>').join('')+'</div>'+
    '<small id="fateGateHint"></small>',
    '<button id="fateRun" class="born"></button><button id="fateReturn">继续修行</button>');
  html('confirm','真身出战',
    '<div id="fateVersus"></div><div class="fatePreview"><canvas width="760" height="308" id="fatePreview"></canvas><b>战</b></div>'+
    '<div class="fateLabel" id="fateClue"></div><p id="fateGround"></p><p id="fateChain"></p>',
    '<small id="fateDanger">真身入场无法撤回，败者陨落，遗宝可能被夺。</small><div class="fateOptions"><button data-back>暂不出战</button><button class="fatal" id="fateFight">生死开战</button></div>');
  html('ledger','天命列传',
    '<div class="fateOptions" id="fateTabs"><button data-tab="life">今生</button><button data-tab="past">历代</button></div>'+
    '<div id="fateLife"></div><div id="fatePast" hidden></div>',
    '<div class="fateOptions"><button id="fateLocate">定位</button><button id="fateGiftMore">天赐</button>'+
    '<button id="fateDescend" class="born" hidden>传人接续</button><button id="fateReplace">改选</button><button id="fateRelease">放归</button></div>');
  html('pastLife','前人列传','<div id="fateBiography"></div>',
    '<div id="fateOldLinks" class="fateOptions"></div>');
  html('heirs','天命有继',
    '<div id="fateGrudge"></div><div class="fateLabel">亲缘及卷本传人</div><div id="fateKin"></div>',
    '<div class="fateOptions"><button id="fateTrace">陨落留痕</button><button id="fateOther">从众生中挑选</button></div>');
  html('rising','天榜黑马',
    '<div class="fatePortrait"><canvas id="fateWildPortrait" width="820" height="300"></canvas></div>'+
    '<div id="fateWildName" class="fateLabel"></div><p id="fateWildHistory"></p><p id="fateWildSkill"></p><p id="fateWildState"></p>',
    '<div class="fateOptions"><button id="fateFindWild">定位</button><button id="fateWildWait">放手演化</button><button id="fateWildFight" class="born">约战</button></div>');
  html('release','放归人间',
    '<p>此人保留境界、功法与法宝，今后按常人速度修炼，失去天命加持。已发生的事保留在列传中。</p>',
    '<div class="fateOptions"><button data-back>继续护道</button><button id="fateLetGo" class="born">放归人间</button></div>');
  const newName=$('#fateNewName');
  let candidate,reminder;
  function rising(){
    const echo=w.skyChallenger();
    if(echo)return echo;
    const a=w.rising&&w.rivalActor(w.rising);
    return a&&w.riseOf(a)&&a
  }
  function news(p,r){
    const a=p&&(!r||r.end&&r.won===r.chosen.side&&result())&&rising();
    show('fateNews',!!a);candidate=a;
    if(!a)return;
    const echo=w.skyChallenger()===a,record=echo?w.mandate.echo:w.riseOf(a);
    set('fateNews',echo?'灵潮入世 · '+a.name+'　'+(record.start===a.rank?w.realm(a)+' · 得机缘':ranks[record.start]+' → '+w.realm(a))+'  ›':
      '黑马 · '+a.name+'　天榜 '+record.from+' → '+record.pos+' 名  ›')
  }
  $('#fateNews').onclick=()=>{
    const a=candidate;
    if(!a||w.person(a.uid)!==a)return;
    const echo=w.skyChallenger()===a,record=echo?w.mandate.echo:w.riseOf(a);
    if(!record)return;
    const style=w.styleOf(a),rank=w.leaders().findIndex(row=>row.p===a)+1;
    mandateFx.portrait($('#fateWildPortrait').getContext('2d'),a,style);
    set('fateWildName',a.name+' · '+w.realm(a)+' · 天榜第 '+rank+' 名');
    const route=record.awake?'返祖觉醒':record.kills?'一年斩杀 '+record.kills+' 人':record.gain?'连破 '+record.gain+' 境':'战力大涨';
    set('fateWildHistory',record.year+' 年，'+a.name+route+'，从第 '+record.from+' 名冲到第 '+record.pos+' 名。'+
      (echo?'三界洞开时，他接住了散落的灵潮，从'+ranks[record.start]+'起加快修炼，仍要自己登峰渡劫。':''));
    set('fateWildSkill',w.schoolList()[style].name+' · '+w.schoolList()[style].trait+'。');
    const why=w.ringReason(a)?a.name+w.ringReason(a):w.ringReason(me())?me().name+w.ringReason(me()):'';
    set('fateWildState','战力 '+w.might(a)+' · '+a.wins+' 杀 · '+Math.ceil(a.hp)+' 血 · '+(why||a.action));
    $('#fateWildFight').disabled=!!why||!!w.rival;
    push('rising')
  };
  $('#fateFindWild').onclick=()=>{
    const a=candidate;leave();
    if(a&&w.person(a.uid)===a){center(a);scale=Math.max(scale,11);inspect(a)}
  };
  $('#fateWildWait').onclick=()=>{dismiss();resume()};
  $('#fateWildFight').onclick=()=>confirmBattle(null,false,candidate);
  function rememberName(){
    if(selected)drafts.set(selected,newName.value)
  }
  function suggestion(pick){
    const legal=a=>!w.mandateReason(a);
    const people=w.people.filter(a=>!a.beast&&a.age>=12&&legal(a));
    const mortal=people.find(a=>!a.rank&&!a.home)||people.find(a=>!a.rank);
    const high=w.leaders().find(({p})=>legal(p))?.p;
    const wild=people.find(p=>!p.team&&!p.home&&p!==mortal&&p!==high);
    const rows=[],star=w.favoriteActor();
    for(const [p,title] of [[pick,'此人'],[star&&legal(star)?star:null,'偏爱'],[mortal,'凡人'],[high,'强者'],[wild,'散修']]){
      if(p&&!rows.some(row=>row.p===p)&&rows.length<3)rows.push({p,title})
    }
    if(!rows.length&&people[0])rows.push({p:people[0],title:'有缘人'});
    return rows
  }
  function choose(p){
    if(p&&message(w.mandateReason(p)))return;
    const group=suggestion(p);
    if(!group.length){
      note('暂无合适人选。可在陆地投放凡人，或等修士忙完。');
      if(stage.hidden)leave();
      return
    }
    const holder=$('#fateSuggest');holder.replaceChildren();
    for(const row of group){
      const b=el('button','',row.p.name);b.dataset.pick=row.p.uid;b.prepend(el('small','',row.title));
      b.onclick=()=>selectPerson(row.p);holder.append(b)
    }
    selectPerson(group[0].p);push('choose')
  }
  function selectPerson(p){
    rememberName();selected=p;path=w.styleOf(p);
    newName.value=drafts.get(p)??p.name;
    for(const btn of $('#fateSuggest').children)btn.setAttribute('aria-pressed',String(+btn.dataset.pick===p.uid));
    set('fateBefore',w.realm(p)+' · '+p.age+' 岁');
    set('fateGift','混沌灵根 · '+(w.edition(p)?'保留原卷':w.bookName(p.book??1)+'定本')+' · '+(p.item?'原器升三品':'三品流火印')+' · 帝流浆');
    set('fateRisk',(me()?me().name+'将失去天命。':'')+(p.home?'离村入道。':'')+'渡劫可能身陨，胜负随世界保存。');
    set('fatePick',me()?'改选此人 · 赐下天命':'赐下天命');
    paintPaths()
  }
  function paintPaths(){
    if(!selected)return;
    set('fateBeyond','法相 · '+w.schoolList()[path].name);
    set('fateTrait',mandateCuts[path].tip);
    for(const b of $('#fateStyles').children){
      const i=+b.dataset.style;
      b.setAttribute('aria-pressed',String(i===path));
      mandateFx.icon(b.firstChild.getContext('2d'),i)
    }
    mandateFx.portrait($('#fatePortrait').getContext('2d'),selected,path)
  }
  $('#fateStyles').onclick=e=>{
    const b=e.target.closest('[data-style]');if(!b)return;
    path=+b.dataset.style;paintPaths();tone(470)
  };
  $('#fatePick').onclick=()=>{
    const name=newName.value.trim();
    if(!name){note('请为他留一个名字');newName.focus();return}
    rememberName();launch('choose',{actor:selected,style:path,name})
  };
  function pickRow(p,text,cb){
    const b=el('button','fateRow');
    b.append(el('b','',p.name+' · '+w.realm(p)),el('small','',text));
    b.dataset.actor=p.uid;b.onclick=cb;return b
  }
  function showRoster(){
    const list=$('#fateRows'),filter=$('#fateSearch').value.trim().toLowerCase(),fragment=document.createDocumentFragment();
    for(const p of w.people){
      if(p.beast||p.age<12||w.destined(p))continue;
      const text=(w.sect(p.team)?.name||(p.home?'村民':'散修'))+' · '+p.age+' 岁 · '+w.schoolList()[w.styleOf(p)].name;
      if(filter&&!(p.name+w.realm(p)+text).toLowerCase().includes(filter))continue;
      const why=w.mandateReason(p);
      const b=pickRow(p,why||text,()=>{pop();selectPerson(p)});
      b.disabled=!!why;fragment.append(b)
    }
    if(!fragment.childElementCount)fragment.append(el('p','','没有找到年满十二岁的合适人选。'));
    list.replaceChildren(fragment);registry.get('roster').scroll.scrollTop=0
  }
  $('#fateSearch').oninput=showRoster;
  $('#fateRoster').onclick=()=>{$('#fateSearch').value='';showRoster();push('roster')};
  function portals(){
    const d=w.mandate,p=me();
    if(!p)return;
    let canWait=false;
    set('fatePortal',p.name+' · '+w.realm(p)+'　'+Math.ceil(p.hp)+' 血　已破 '+d.seals.length+' / 3 界');
    for(const door of $('#fateDoors').children){
      const i=+door.dataset.fateGate,preview=w.gateInfo(i);
      mandateFx.gateImage(door.firstChild.getContext('2d'),i);
      const label=door.lastChild;
      label.querySelector('small').textContent=preview.enemy+' · '+ranks[preview.rank]+(preview.minions?' ＋ '+preview.minions+' 妖将':'');
      label.querySelector('em').textContent=preview.won?'已破 · 获一界之力':p.rank<preview.open?ranks[preview.open]+' 开启':preview.waitable?preview.why+' · 等候提醒':preview.why||preview.threat;
      canWait||=preview.waitable;
      door.disabled=!!preview.why&&!preview.waitable;door.classList.toggle('won',preview.won)
    }
    const n=w.nextSkyGate();
    const info=n>=0?w.gateInfo(n):null;
    set('fateRun',n<0?'再开第 '+(d.rounds+1)+' 重天':p.rank<20?'成帝时提醒我':info.waitable?'可连战时提醒我':'连战 · 剩余 '+(3-d.seals.length)+' 界');
    $('#fateRun').disabled=n<0?!!w.rival:p.rank===20&&!!info.why&&!info.waitable;
    set('fateGateHint',n<0?'已杀穿三界。下一重天界主更强，三道界印重新收集。':
      '每破一界，伤害提高 5%，回复至多 36 血。三界尽破，天榜黑马也能借灵潮加快修炼。');
    if(canWait)set('fateGateHint','选择等候后，世界会继续运行。界门就绪时会暂停，等你决定是否出战。收起可取消提醒。');
    set('fateReturn',p.rank===20?'回到仙帝身边':'继续修行');push('gates')
  }
  function confirmBattle(gate,chain=false,q=null){
    const p=me();if(!p)return;
    const info=q?null:w.gateInfo(gate);
    if(info&&message(info.why))return;
    const d=w.mandate;
    confirm={gate,chain,q};
    const name=info?.enemy||q.name;
    const c=$('#fatePreview').getContext('2d');
    mandateFx.backdrop(c,info?gate+1:0,0,0,760,308,.15);
    c.fillStyle='#08122259';c.fillRect(0,0,760,308);
    mandateFx.sprite(c,d.style,191,298,265);
    mandateFx.sprite(c,q?(q.gateOrigin!=null?8+q.gateOrigin:w.styleOf(q)):8+gate,569,298,272,true);
    const rise=q&&(q===w.skyChallenger()?d.echo:w.riseOf(q)),grudge=q&&SkyGates.same(q,d.foe);
    set('fateVersus',p.name+'　'+Math.ceil(p.hp)+' 血　对　'+name+'　'+(q?w.realm(q):ranks[info.rank]));
    set('fateClue',q?(grudge?'旧仇 · '+d.predecessor.name+'的死敌':rise?'黑马 · 第 '+rise.from+' 名冲至第 '+rise.pos+' 名':
      (w.wild(q)?'野生强者':'天榜强者')+' · '+w.schoolList()[w.styleOf(q)].name+' · '+Math.ceil(q.hp)+' 血'):info.name+' · '+info.threat);
    const field=w.rivalSites(p,q||p);
    set('fateGround',(q?(grudge&&q.item&&q.item.id===d.heirloom?.id?'仇家携有遗宝'+w.relicName(q.item)+'，胜后可传出手中法宝、取回遗宝。':'')+'战力 '+w.might(p)+' 对 '+w.might(q)+'。'+w.schoolList()[w.styleOf(q)].trait+'。':
      info.minions?'妖王与 '+info.minions+' 名妖将一同踏入山海。':'')+
      (field?'脚下灵气 '+w.qiAt(p)+'。':'')+(p.rank===20&&!q?'血量 ≤ 48 可耗 96 灵气反击一次。':''));
    const remaining=skyGates.filter((g,i)=>!d.seals.includes(i));
    set('fateChain',chain?'依次迎战'+remaining.map(g=>g.name).join('、')+'。收起后继续，遇要务会等候。':'');
    show('fateChain',chain);
    set('fateFight',chain?'连战到底':grudge?'报仇雪恨':'生死开战');
    push('confirm')
  }
  // A reminder belongs to the viewer, never to the save. It can only
  // return to the preview. Even at high speed it never authorizes a fight.
  function awaitGate(gate,rank){
    reminder={gate,rank};dismiss();resume();
    note((rank===20&&me().rank<20?'成帝后':'界门就绪后')+'会暂停，等你决定是否出战')
  }
  $('#fateDoors').onclick=e=>{
    const b=e.target.closest('[data-fate-gate]');
    if(!b||b.disabled)return;
    const i=+b.dataset.fateGate,info=w.gateInfo(i);
    if(info.waitable)awaitGate(i,info.open);
    else confirmBattle(i)
  };
  $('#fateRun').onclick=()=>{
    const n=w.nextSkyGate();
    if(n<0){if(!message(w.mandateCommand('next'))){pop();portals();sync()}return}
    if(me().rank<20||w.gateInfo(n).waitable)return awaitGate(n,20);
    confirmBattle(n,true)
  };
  $('#fateReturn').onclick=()=>{dismiss();resume()};
  $('#fateFight').onclick=()=>{
    if(!confirm)return;
    const {gate,chain,q}=confirm;
    if(q)launch('duel',{actor:q});else launch('gate',{gate,chain})
  };
  function timeline(chapters){
    const list=el('div','fateTimeline');
    for(const row of chapters){
      const line=el('div','');line.dataset.kind=row.kind;
      line.append(el('small','',row.year+' 年'),el('span','',row.text));list.append(line)
    }
    return list
  }
  function pastLife(a){
    const box=$('#fateBiography'),foot=$('#fateOldLinks'),fall=w.mandateFall(a);
    const lives=[w.mandate,...w.mandateHistory],index=lives.indexOf(a);
    const next=lives[index-1],older=lives[index+1],still=w.rivalActor(a);
    const title='第 '+a.no+' 世 · '+a.name+' · '+w.schoolList()[a.style].name;
    box.replaceChildren(el('div','fateLabel',title));foot.replaceChildren();
    const lines=[
      '灵历 '+a.year+' 至 '+a.until+' 年，'+ranks[a.first]+' → '+ranks[a.rank]+'。承命期间斩敌 '+(a.wins-a.base)+' 人，杀穿三界 '+a.rounds+' 次。'+a.end+'。',
      (a.predecessor?'承自'+a.predecessor.name+'。':'')+(a.student?'传道于'+a.student.name+'。':'')+
        (next&&SkyGates.same(next.predecessor,a)?next.name+'于 '+next.year+' 年接续天命。':'')
    ];
    if(fall?.title)lines.push('遗卷《'+fall.title+'》'+(fall.reader?'，后由'+fall.reader.name+'在灵脉悟得。':'。'));
    if(fall?.item){
      const holder=w.people.find(p=>p.item?.id===fall.item.id);
      const vault=w.sects.find(s=>s.relics?.some(r=>r.id===fall.item.id));
      const where=holder?'现由'+holder.name+'持有':vault?'现藏于'+vault.name:'暂未查到持有人';
      lines.push('遗宝'+w.relicName(fall.item)+' · 器号 '+fall.item.id+'，'+where+'。')
    }
    if(a.echo)lines.push('破界灵潮被'+a.echo.name+'接住，境界曾达'+ranks[a.echo.rank]+'。');
    for(const str of lines)if(str)box.append(el('p','',str));
    box.append(el('div','fateLabel','末年纪事'),timeline(a.chapters));
    const button=(text,id,fn)=>{
      const btn=el('button','',text);btn.id=id;btn.onclick=fn;foot.append(btn)
    };
    if(older)button('上一世','fateOlder',()=>pastLife(older));
    if(fall)button('陨落留痕','fateOldTrace',()=>readLegacy(fall));
    else if(still)button('寻访此人','fateOldPerson',()=>{leave();center(still);inspect(still)});
    if(next===w.mandate)button('回今生','fateNow',()=>{pop();tab('life')});
    else if(next)button('下一世','fateNewer',()=>pastLife(next));
    push('pastLife');registry.get('pastLife').scroll.scrollTop=0
  }
  function ledger(){
    const d=w.mandate,p=me();
    const life=$('#fateLife'),past=$('#fatePast');
    life.replaceChildren(el('div','fateLabel',d.name+' · '+ranks[d.rank]+' · '+d.wins+' 杀'));
    if(p)life.append(el('p','',w.rootName(p)+'灵根 · '+(w.edition(p)?'《'+w.volumeTitle(p.volume)+'》':'未修卷本')+' · '+(p.item?w.relicName(p.item)+' #'+p.item.id:'未携法宝')));
    if(p?.rank>=5)life.append(el('p','',mandateCuts[d.style].name+' · '+mandateCuts[d.style].tip));
    if(d.bout&&w.lastRival?.at===d.bout.at){
      const btn=el('button','fateRow','上场战报 · '+d.bout.kind+' ›');btn.onclick=report;life.append(btn)
    }
    if(candidate){
      const btn=el('button','fateRow','天榜黑马 · '+candidate.name+' · '+w.realm(candidate)+' ›');
      btn.onclick=()=>$('#fateNews').click();life.append(btn)
    }
    life.append(timeline(d.chapters));past.replaceChildren();
    for(const a of [d,...(w.mandateHistory||[])]){
      const btn=el('button','fateRow');
      const from=a.predecessor;
      btn.append(el('b','','第 '+a.no+' 世 · '+a.name+' · '+ranks[a.rank]),
        el('small','',(from?'承自'+from.name+' · ':'')+a.year+' 年起 · '+a.wins+' 杀 · '+a.seals.length+' 枚界印'+(a.rounds?' · 杀穿 '+a.rounds+' 次':'')+' · '+(a.end||'在世')));
      btn.dataset.life=a.no;btn.onclick=()=>a===d?tab('life'):pastLife(a);
      past.append(btn)
    }
    show('fateLocate',!!p||!!w.mandateFall());
    show('fateGiftMore',!!p&&!w.inRing(p));
    show('fateRelease',!!p&&!w.inRing(p));
    show('fateDescend',!p&&!!w.mandateFall());
    $('#fateReplace').disabled=!!w.inRing(p);
    tab(ledgerTab);push('ledger')
  }
  function tab(key){
    ledgerTab=key;show('fateLife',key==='life');show('fatePast',key==='past');
    for(const b of $('#fateTabs').children)b.setAttribute('aria-pressed',String(b.dataset.tab===key))
  }
  function readLegacy(e){
    leave();rivalView.legacy(e,()=>open())
  }
  function report(){
    const r=w.lastRival;
    if(!r)return;
    leave();rivalView.report(r,()=>open())
  }
  function heirs(){
    const line=w.succession();
    if(!line)return choose();
    const {entry:e,rows}=line,killer=e.killer&&w.rivalActor(e.killer);
    const kin=line.no===w.mandate.no?'':w.mandate.name+'这一世暂无合适传人，循师承找到第 '+line.no+' 世的传人。';
    const list=$('#fateKin');list.replaceChildren();
    set('fateGrudge',kin+(e.killer?e.name+'陨于'+e.killer.name+'之手。':e.name+'身陨。')+
      (killer?'传人可在「寻仇」中挑战仇家。':'')+(e.title?'遗卷《'+e.title+'》。':''));
    for(const {p,tags} of rows){
      const reason=w.mandateReason(p);
      const btn=pickRow(p,tags.join(' · ')+(reason?' · '+reason:' ›'),()=>choose(p));
      btn.disabled=!!reason;list.append(btn)
    }
    if(!list.children.length)list.append(el('p','','此时尚无在世传人。去陨落之地等人悟卷，或另选有缘人。'));
    push('heirs')
  }
  $('#fateTabs').onclick=e=>{if(e.target.dataset.tab)tab(e.target.dataset.tab)};
  $('#fateLocate').onclick=()=>{
    const p=me()||w.mandateFall();leave();center(p);scale=13;
    if(p&&w.person(p.uid)===p)inspect(p)
  };
  $('#fateReplace').onclick=()=>choose();
  $('#fateRelease').onclick=()=>push('release');
  $('#fateLetGo').onclick=()=>{
    if(!message(w.mandateCommand('release'))){leave();note('天命已收，此人仍在山海中修行')}
  };
  $('#fateGiftMore').onclick=()=>{const p=me();leave();rivalView.gift(p,()=>open())};
  $('#fateRecord').onclick=()=>{ledgerTab='life';ledger()};
  $('#fateExit').onclick=leave;
  $('#fateFollow').onclick=()=>{locked=true;$('#fateFollow').hidden=true;draw(0)};
  $('#fateRain').onclick=()=>{
    if(!message(w.mandateCommand('rain'))){tone(620);skyStage.observe();sync()}
  };
  function resume(){
    skyStage.resume();paused=false;dtSum=0;lastKey='';sync();refresh()
  }
  function pause(){
    if(top())return;
    paused=!paused;sync();refresh()
  }
  $('#fatePause').onclick=pause;
  $('#fateGates').onclick=()=>{
    if(!reminder)return portals();
    reminder=null;lastKey='';sync();note('已取消提醒')
  };
  $('#fateContinue').onclick=portals;
  $('#fateReport').onclick=report;
  $('#fateRest').onclick=resume;
  $('#fateDescend').onclick=$('#fateRelay').onclick=heirs;
  $('#fateRepick').onclick=$('#fateOther').onclick=()=>choose();
  $('#fateRemains').onclick=()=>readLegacy(w.mandateFall());
  $('#fateTrace').onclick=()=>readLegacy(w.succession().entry);
  $('#fateStop').onclick=()=>{
    if(!message(w.mandateCommand('stop'))){sync();note('不再自动开启下一界')}
  };
  function revenge(){
    const d=w.mandate;
    const q=d.foe&&w.rivalActor(d.foe);
    return q&&!d.avenged&&!q.beast&&q!==me()&&q
  }
  $('#fateRival').onclick=()=>{
    const p=me(),star=rising(),q=revenge()||star&&!w.ringReason(star)&&star||w.challenger(w.leaders());
    if(w.rival){note('本界已有生死斗，稍后再约');return}
    if(!q||!w.ringEligible(q)){note('暂无合适的对手');return}
    if(q===star&&candidate===q&&!revenge()){$('#fateNews').click();return}
    const why=w.ringReason(p)||w.ringReason(q);
    if(why){note((w.ringReason(p)?p:q).name+why);return}
    confirmBattle(null,false,q)
  };
  function pathReadout(p,d){
    const trial=p.job?.trial&&w.trialRule(p),need=w.need(p),summit=p.rank===20;
    const percent=trial?p.job.pulse/(16*trial.waves):summit?p.hp/100:p.xp/need;
    const text=trial?trial.title+' · '+Math.min(trial.waves,1+Math.floor(p.job.pulse/16))+'/'+trial.waves:
      summit?'仙帝 · '+Math.ceil(p.hp)+' 血':w.realm(p)+' → '+ranks[p.rank+1];
    set('fateStatus',text);
    set('fatePower','战力 '+w.might(p)+' · '+p.wins+' 杀');
    bar('fateProgress',percent);
    const rise=rising();
    const alert=rise&&w.riseOf(rise);
    let desc=trial?'渡劫 '+Math.round(w.trialInfo(p).chance*100)+'% · '+(p.job.rain?'天雨护道':'降帝流浆可护道'):
      summit?'破界可夺界印 · '+d.seals.length+'/3　灵气 '+w.qiAt(p):
      w.summitFull(p)?'化神已满，静候空位':
      (p.job?.mandate?'修为 '+Math.min(Math.floor(p.xp),need)+' / '+need:p.action)+' · 灵气 '+w.qiAt(p)+' · '+Math.ceil(p.hp)+' 血';
    if(!trial&&reminder&&p.rank>=reminder.rank)desc='候战 · '+(w.gateInfo(reminder.gate).why||'界门将开');
    else if(!trial&&rise&&newsHidden){
      if(w.skyChallenger()&&w.time%48<20)desc='黑马 '+rise.name+' · '+w.realm(rise)+' · '+rise.action;
      else if(alert&&alert.pos<=3&&alert.year>=w.year-1&&w.time%32<12)desc='黑马 '+rise.name+' 冲到天榜第 '+alert.pos+' 名'
    }
    if(d.expedition?.waiting)desc=d.expedition.waiting+' · 空闲后续战';
    set('fateDesc',desc);
    const k=p.rank===20?20:p.rank>=15?15:p.rank>=10?10:p.rank>=5?5:0;
    for(const node of $('#fateSteps').children){
      node.classList.toggle('done',+node.dataset.rank<=k);
      node.classList.toggle('live',+node.dataset.rank===k)
    }
    set('fateGates',reminder?'取消提醒':d.seals.length===3?'再破三界':p.rank>=20?'杀穿三界':'破界');
    set('fateRival',revenge()?'寻仇':'约战黑马')
  }
  function fightReadout(r,d){
    const b=r.breach,i=r.chosen.side,h=skyStage.lastHit;
    for(let k=0;k<2;k++){
      const ref=k?b?.king||r.pair[1-i]:r.chosen;
      const a=w.rivalActor(ref),hp=a?.hp||0;
      set('fateSide'+k,ref.name+' · '+ranks[a?.rank??(k?r.pair[1-i].rank:d.rank)]);
      bar('fateHealth'+k,hp/100);
      const state=!a?'陨落':k&&r.pack?.length>1?'妖将 '+(r.pack.length-1):
        a.job?.feral?'兽化':w.stoned(a)?'石化':a.wardUntil>w.time?'灵域':a.vines?'缚足':a.decree?'帝印':
        w.styleOf(a)===2?'魂力 '+(a.harvest||0):'灵息 '+(a.spirit||0);
      set('fateVital'+k,a?Math.ceil(hp)+' 血 · '+state:state)
    }
    const won=r.won===i,ended=r.end!=null;
    const desc=ended?(won?d.name+'胜 · '+(d.bout?.kills||0)+' 斩'+(d.bout?.heal?' · 回复 '+Math.ceil(d.bout.heal)+' 血':''):r.won===-1?'未分胜负':d.end):
      h?h.actor+' · '+h.name+(h.damage?'　−'+Math.ceil(h.damage):h.heal?'　+'+Math.ceil(h.heal):''):r.kind;
    set('fateMove',desc);
    set('fateNext',ended&&d.expedition?.waiting?d.expedition.waiting+' · 空闲后续战':
      ended&&d.expedition?'连战 · '+skyGates[w.nextSkyGate()]?.name+' 将开':ended?
      (d.seals.length===3&&b?(w.skyChallenger()?w.skyChallenger().name+'得灵潮 · 杀穿第 '+d.rounds+' 重天':'三道界印已齐 · 杀穿第 '+d.rounds+' 重天'):d.bout?.loot?'夺得'+w.relicName(d.bout.loot):'交锋 '+(r.end-r.at)+' 刻'):
      (h?.guard?'应招 · '+h.guard:r.chosen.surge?'帝威已发':b?'界门已开 · 已斩 '+(d.wins-r.chosen.start)+' 人':'胜负将改变这方天地'));
    set('fateRest',d.seals.length===3?'放手演化':'休养');
    set('fateContinue',d.seals.length===3?'下一重天':'再破界')
  }
  function sync(){
    if(owner&&!active())leave();
    const d=w.mandate;
    const label=!d||d.end&&!d.fall?'天命':d.end?'传人':w.rival?.chosen||d.expedition?'观战':d.rank>=20?'破界':'天命';
    if(trigger.firstChild.textContent!==label)trigger.firstChild.textContent=label;
    trigger.classList.toggle('crowned',!!d&&!d.end&&d.rank>=20);
    if(!session()||!d||top())return;
    const p=me(),r=skyStage.ring;
    const key=[w.time,d.no,d.rank,paused,result(),!!d.expedition,!!r,r?.end,p?.hp,p?.xp,d.seals.length,d.lastRain?.at].join('|');
    if(key===lastKey)return;
    lastKey=key;
    const dead=!p;news(p,r);
    set('fateName',d.name+' · '+ranks[d.rank]);
    set('fateSeason','第 '+d.no+' 世 · 灵历 '+w.year+' 年');
    set('fatePause',paused?'继续':'暂停');
    show('fatePause',!dead);
    for(const [k,a] of Array.from($('#fateBadge').children).entries())a.classList.toggle('marked',d.seals.includes(k));
    show('fatePath',p&&!r);show('fateBattle',!!r&&!dead);show('fateDeath',dead);
    show('fateManage',p&&!r);show('fateAfter',p&&r&&result());
    show('fateLegacy',dead);show('fateStop',d.expedition);
    set('fateStop',d.expedition?.waiting?'取消续战':'止于本战');
    if(dead){
      const e=w.mandateFall(),holder=e?.item&&w.people.find(q=>q.item?.id===e.item.id);
      set('fateLost',d.name+' · '+d.end+' · '+d.wins+' 杀');
      set('fateAshes',holder?holder.name+'持有'+w.relicName(holder.item)+' · 器号 '+holder.item.id:e?.spring!=null?'灵归战场，后辈可在灵脉悟卷':'旧事已记入天命列传');
      show('fateRemains',!!e)
    }else if(r)fightReadout(r,d);
    else pathReadout(p,d);
    viewBox=null
  }
  function step(){
    if(!session())return false;
    skyStage.observe();
    sync();
    if(reminder&&!skyStage.ring&&me()&&me().rank>=reminder.rank){
      const info=w.gateInfo(reminder.gate);
      if(!info.why||!info.waitable){
        reminder=null;lastKey='';$('#tip').hidden=true;sync();portals();return true
      }
    }
    return false
  }
  function draw(dt){
    if(!session()||!w.mandate)return false;
    if(!viewBox){
      viewBox=$('#fateArena').getBoundingClientRect();
      newsHidden=viewBox.height<365||viewBox.width>viewBox.height
    }
    if(top())return;
    const p=me();
    if(locked&&p)fieldView.follow(p,w.rivalTarget(p),viewBox.bottom,dt,viewBox.top);
    skyStage.draw(dt)
  }
  function relayout(){viewBox=null}
  const observer=new ResizeObserver(relayout);
  observer.observe(stage.querySelector('#fateArena'));observer.observe($('#hud'));
  for(const img of [$('#figures'),$('#avatars'),$('#firmament')]){
    if(!img.complete)img.addEventListener('load',()=>{
      if(top()?.name==='choose')paintPaths()
    },{once:true})
  }
  addEventListener('pagehide',()=>{observer.disconnect()});
  addEventListener('pageshow',()=>{observer.observe(stage.querySelector('#fateArena'));observer.observe($('#hud'));viewBox=null});
  // Keep the cached screens out of queries and keyboard navigation used by
  // the other map tools until this controller owns the current overlay.
  stage.remove();pages.remove();
  trigger.onclick=()=>open();
  if(paused&&(w.rival?.breach||w.mandate?.expedition))note('破界已暂停，点「观战」可继续');
  sync();
  return {open,leave,sync,back,step,draw,pause,relayout,
    manual(){if(session()&&locked){locked=false;$('#fateFollow').hidden=!me()}},
    get active(){return active()},get blocked(){return blocked()},
    get rate(){return session()&&w.rival?.chosen&&(w.rival.breach||w.rival.met!=null||w.rival.hits.length)?(skyStage.striking?1.95:3.05):0}}
})();

;
'use strict';
// These are two groups of the map HUD. Keep the original controls (including
// their shortcuts, live labels and click handlers) when the device rotates.
window.mapHud=(()=>{
  const hud=$('#hud'),craft=$('#craftToggle'),life=$('#lifeToggle'),eye=$('#clearHud');
  const trays=new Map([[craft,nav],[life,$('#rivalKeys')]]);
  const watch=$('#watch'),provoke=$('#provoke'),destiny=$('#destiny');
  life.insertAdjacentHTML('afterbegin',emblem(13));
  function toolLabel(i){
    craft.innerHTML=emblem(i||7)+(i?labels[i]:'造物');
    craft.title=i?tips[i]:'选择造物工具'
  }
  function display(button){
    for(const [entry,tray] of trays){
      const expanded=entry===button;
      entry.setAttribute('aria-expanded',expanded);
      tray.classList.toggle('unfolded',expanded)
    }
    if(button)fingers.clear();
    mapLife.invalidate()
  }
  function clean(value){
    wayfinder.invalidate();
    hud.classList.toggle('clearMap',value);
    eye.setAttribute('aria-pressed',value);
    eye.title=value?'恢复界面':'清屏';
    eye.setAttribute('aria-label',eye.title);
    mapLife.invalidate()
  }
  function dismiss(){
    for(const [entry,tray] of trays){
      if(!tray.classList.contains('unfolded'))continue;
      const restore=tray.contains(document.activeElement);
      display(null);
      if(restore)entry.focus({preventScroll:true});
      return true
    }
    return false
  }
  function reset(){
    dismiss();
    if(hud.classList.contains('clearMap'))clean(false)
  }
  function layout(){
    // The window chooses the layout. Toy insets only affect the space inside it.
    const compact=innerWidth>innerHeight;
    if(compact===hud.classList.contains('compactMap'))return;
    reset();
    hud.classList.toggle('compactMap',compact);
    if(compact){
      life.before(watch,destiny);
      $('#rivalKeys').append(provoke)
    }else{
      $('#zoom').append(watch,provoke);
      $('#topRank').after(destiny)
    }
  }
  for(const [entry,tray] of trays)entry.onclick=e=>{
    display(tray.classList.contains('unfolded')?null:entry);
    if(!e.detail&&tray.classList.contains('unfolded'))tray.querySelector('button').focus({preventScroll:true})
  };
  hud.addEventListener('click',e=>{
    if(!e.target.closest('#craftToggle,#lifeToggle,#plus,#minus'))dismiss()
  },true);
  $('#exitTool').onclick=()=>select(0);
  eye.onclick=()=>clean(!hud.classList.contains('clearMap'));
  toolLabel(tool);
  return {layout,reset,dismiss,toolLabel,
    get compact(){return hud.classList.contains('compactMap')},
    get clean(){return hud.classList.contains('clearMap')}
  }
})();
// Keep the canvas in screen coordinates. Only move the HUD and remeasure its hit boxes.
(()=>{
  const root=document.documentElement;
  if(platform.container||platform.reserveTop)root.classList.add('toyPending');
  // Insets are independent of accounts. Only the hosted Toy entry needs to load an SDK.
  function watchInsets(update){
    let stopped=false,off,revision=0,timer,api;
    function accept(state){
      // Toy's video bar is outside the game viewport. Only the top capsule
      // overlays this page. A partial top-only update is valid here too.
      const top=state?.safeArea?.top;
      if(stopped||!Number.isFinite(top)||top<0)return;
      clearTimeout(timer);
      revision++;
      update({top,right:0,bottom:0,left:0})
    }
    async function read(){
      const id=++revision;
      try{
        const state=await api.getContainerState();
        // A change pushed during the initial read is newer than its result.
        if(id===revision)accept(state)
      }catch{} // Regular web pages have no Toy container.
    }
    function resized(){clearTimeout(timer);timer=setTimeout(read,100)}
    async function start(){
      api=platform.container();
      if(api?.then)api=await api;
      if(stopped)return;
      if(typeof api.getContainerState==='function'){
        read();
        // A webview resize can precede a push or arrive without one.
        // A valid change event cancels the pending fallback read.
        addEventListener('resize',resized)
      }
      if(typeof api.onContainerChange==='function'){
        try{off=api.onContainerChange(accept)}catch{}
      }
    }
    if(platform.container)start().catch(()=>{});
    return ()=>{
      stopped=true;clearTimeout(timer);
      removeEventListener('resize',resized);
      if(typeof off==='function')off()
    }
  }
  let previous,unsubscribe;
  function layout(){
    mapHud.layout();
    mapLife.invalidate();
    wayfinder.invalidate();
    clashView.relayout();
    window.tribeView?.relayout();
    // Switching notch sides moves the arena without resizing it.
    window.mandateView?.relayout();
    if(mapHud.compact&&focus&&!panel.hidden&&!panel.classList.contains('modal')&&Number.isFinite(focus.x+focus.y)){
      frameInspector(focus)
    }
  }
  function apply(area){
    const sides=['top','right','bottom','left'];
    if(area.left+area.right>=innerWidth||area.top+area.bottom>=innerHeight)return;
    if(sides.every(side=>area[side]===previous?.[side]))return;
    previous={...area};
    for(const side of sides)root.style.setProperty('--toy-'+side,area[side]+'px');
    root.classList.remove('toyPending');
    layout()
  }
  function start(){
    layout();
    unsubscribe=watchInsets(apply);
    addEventListener('resize',layout)
  }
  addEventListener('pagehide',()=>{
    removeEventListener('resize',layout);
    unsubscribe()
  });
  addEventListener('pageshow',e=>{if(e.persisted)start()});
  start()
})();
