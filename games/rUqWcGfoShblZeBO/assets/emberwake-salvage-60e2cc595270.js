// 钢索打捞-三件装备. Reuse the game renderer, gear atlas and segmented hull.
window.createBossSalvage=function(T,renderer,canvas,mode,atlas,loot,items,fresh,focus,showcase){
'use strict';
const aspect=1440/742,g=canvas.getContext('2d');
canvas.width=1440;canvas.height=742;
function makeBattleshipShowcase(){
  const ship=new T.Group(),p=[],c=[],indices=[],lines=[],ink=[],rgb=new T.Color();
  const dark=0x283945,steel=0x738fa2,light=0xa3bac5,edge=0x40586c,glass=0x142e39,
    brass=0xc79555,wood=0xa58260,black=0x19242c,red=0x933e31;
  // Paint a single mipmapped atlas locally. Top = teak, middle = side plating,
  // bottom = reusable rolled steel. Leave gutters for the small mip levels.
  function paintAtlas(){
    const sheet=document.createElement('canvas');
    sheet.width=2048;sheet.height=512;
    const g=sheet.getContext('2d',{alpha:false});
    let seed=2718;
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
    function shade(x,y,w,h,stops){
      const gradient=g.createLinearGradient(0,y,0,y+h);
      for(const [t,col] of stops)gradient.addColorStop(t,col);
      rect(x,y,w,h,gradient);
    }
    function shadow(z,x,r,d,alpha=.78){
      g.save();g.translate(1024+z*67,147+x*59);g.scale(r*67,d*59);
      const gradient=g.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,'rgba(13,22,30,'+alpha+')');
      gradient.addColorStop(.59,'rgba(19,22,26,'+alpha*.84+')');
      gradient.addColorStop(1,'rgba(28,20,15,0)');
      rect(-1,-1,2,2,gradient);g.restore();
    }
    rect(0,0,2048,512,'#c7cbce');
    for(let y=0;y<295;y+=5){
      for(let x=-noise()*130;x<2048;){
        const w=98+Math.round(noise()*70);
        const tone=151+Math.round(noise()*36);
        rect(x,y,w,5,'rgb('+tone+','+(tone-32)+','+(tone-65)+')');
        rect(x,y,w,.65,'#473525a3');rect(x,y,1,5,'#392e2299');
        rect(x+4,y+2,1,1,'#543420a3');
        rect(x+10,y+noise()*3+1,w*.65,.52,'#ffe5b560');
        x+=w;
      }
    }
    for(const z of [-9.1,-6.12,5.42,8.02])shadow(z,0,1.49,1.42);
    for(const s of [-1,1]){
      for(const z of [-11,-7.96,7.11,9.69])shadow(z,.97*s,.67,.46);
      for(const z of [-4.49,-1.47,1.17,3.91])shadow(z,1.91*s,.65,.54);
      for(const z of [-12.8,11.82])shadow(z,.53*s,.49,.44);
      for(let j=-6;j<6;j++)shadow(j,1.46*s,1.26,.61,.55);
    }
    shade(0,297,2048,114,[[0,'#56626d'],[.18,'#b8c1c7'],[.48,'#98aaba'],[.74,'#778c9d'],[.85,'#394d63'],[1,'#192d3d']]);
    for(let row=0;row<5;row++){
      const y=302+row*20;
      for(let x=-63*(row%2);x<2048;x+=126){
        rect(x,y,126,20,noise()>.5?'#d6ecf80e':'#10182810');
        rect(x,y,126,1,'#1d33445e');rect(x,y+1,126,.72,'#e5f6ff55');
        rect(x,y,1,20,'#21344169');
        for(let k=2;k<126;k+=5)rect(x+k,y+2,1.2,1.35,'#3549548a');
      }
    }
    for(let j=0;j<162;j++){
      const x=noise()*2048,y=302+20*Math.floor(noise()*4);
      shade(x,y,1+noise()*3,4+noise()*18,[[0,'#87391366'],[1,'#783e2800']]);
    }
    for(let j=0;j<4200;j++)rect(noise()*2048,302+noise()*204,1+noise()*2,1+noise()*4,noise()<.5?'#0b27351a':'#fffed420');
    for(let i=0;i<2048;i+=88){
      rect(i,414,1,95,'#79868e66');rect(i+1,414,1,95,'#ffffff55');
      for(let y=420;y<506;y+=6)rect(i+3,y,1.5,1.5,'#42586888');
    }
    shade(0,413,2048,98,[[0,'#ffffff80'],[.36,'#ffffff55'],[.78,'#75849520'],[1,'#1626389a']]);
    rect(2000,414,48,98,'#ffffff');
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=2;
    return map;
  }
  const uv=[],map=paintAtlas();
  function vertex(pos,col,v=p,t=c){
    v.push(...pos);
    if(col===plank){
      uv.push((1024+pos[2]*67)/2048,1-(147+pos[0]*59)/512);col=0xffffff;
    }else if(col===plating){
      const z=pos[2],h=(pos[1]-.35)/(sheer(z)-.35);
      uv.push((1024+z*67)/2048,1-(302+80*(1-h))/512);col=0xffffff;
    }else if(v===p)uv.push(.988,.098);
    rgb.setHex(col);t.push(rgb.r,rgb.g,rgb.b);
  }
  const plank=-1,plating=-2;
  function line(a,b,col=dark){vertex(a,col,lines,ink);vertex(b,col,lines,ink);}
  function face(a,b,d,e,col){
    const start=p.length/3;
    vertex(a,col);vertex(b,col);vertex(d,col);
    indices.push(start,start+1,start+2);
    if(e){vertex(e,col);indices.push(start+2,start+3,start);}
  }
  // Map a strip around each extrusion. Darken the feet and the underside of overhangs.
  function skin(bottom,top,col,base=.55,cap=1,panels=false){
    let offset=72;
    bottom.forEach((a,i)=>{
      const j=(i+1)%bottom.length,b=bottom[j],u=offset;
      offset+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*60;
      const start=c.length;
      face(a,b,top[j],top[i],col);
      for(let k=0;k<4;k++){
        const foot=k<2,index=start+k*3;
        const f=foot?base:cap;
        c[index]*=f;c[index+1]*=f;c[index+2]*=f;
        if(panels){
          uv[index/3*2]=(k===1||k===2?offset:u)/2048;
          uv[index/3*2+1]=foot?.024:.174;
        }
      }
    });
  }
  function fenced(path,h=.16,step=.36){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/step);
      const at=(t,y)=>[a[0]+(b[0]-a[0])*t,a[1]+y+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
      for(let i=0;i<=n;i++)line(at(i/n,0),at(i/n,h),edge);
      line(at(0,h),at(1,h),light);line(at(0,h*.48),at(1,h*.48),edge);
    }
  }
  function cable(a,b,sag,col=dark){
    let prev=a;
    for(let i=1;i<=10;i++){
      const t=i/10,pt=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*sag*t*(1-t):0));
      line(prev,pt,col);prev=pt;
    }
  }
  // Share fan vertices to keep indices within the 16-bit range.
  function lid(r,col){
    const start=p.length/3;
    for(const q of r)vertex(q,col);
    for(let i=2;i<r.length;i++)indices.push(start,start+i-1,start+i);
  }
  function block(x,y,z,w,h,d,col,bevel=0,taper=1){
    const a=w/2,b=d/2,k=Math.min(a*.9,b*.9,bevel);
    const profile=k?[[a-k,b],[a,b-k],[a,k-b],[a-k,-b],[k-a,-b],[-a,k-b],[-a,b-k],[k-a,b]]:[[a,b],[a,-b],[-a,-b],[-a,b]];
    const ring=(v,s)=>profile.map(([u,r])=>[x+u*s,v,z+r*s]);
    const bottom=ring(y,1),top=ring(y+h,taper);
    skin(bottom,top,col,h>.18?.46:.79,1,h>.22&&w>.5);lid(top,col);lid(bottom,dark);
  }
  function spar(a,b,r,col,end=r,n=8){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=new T.Vector3(0,Math.abs(axis.y)<.95?1:0,Math.abs(axis.y)<.95?0:1).cross(axis).normalize();
    const v=axis.clone().cross(u);
    const ring=(q,r)=>Array.from({length:n},(_,i)=>{
      const t=2*Math.PI*i/n;
      return new T.Vector3(...q).addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();
    });
    const lo=ring(a,r),hi=ring(b,end);skin(lo,hi,col,r>.22?.52:.87,1,r>.3&&b[1]-a[1]>.32);lid(hi,col);lid(lo,col);
  }
  const post=(x,y,z,r,h,col,n=12)=>spar([x,y,z],[x,y+h,z],r,col,r,n);
  const sides=[-1,1],width=z=>2.32*(z>4?1-((z-4)/11)**1.68:z<-5?1-.77*((-z-5)/10)**2.5:1);
  const sheer=z=>1.16+.51*Math.max(0,(z-8)/7)**2+.09*Math.max(0,(-z-10)/5)**2;
  const hull=(s,z,y,f=1)=>[s*width(z)*f,y,z];
  const bands=[[-1.65,.46],[-1.38,.78],[-.85,.92],[-.17,.976],[.12,.986],[.34,.99],[.36,.993],[.82,1],[1.08,1],[1.13,1.008],[1.16,1]];
  const paint=[0x652d2a,red,0xb44b36,black,edge,dark,steel,0x778b96,dark,light];
  function section(s,z,i){
    const [y,f]=bands[i],q=hull(s,z,y+Math.max(0,y-.35)/.81*(sheer(z)-1.16),f);
    q[2]-=Math.max(0,z-11)*.12*(1-y/1.16);
    return q;
  }
  {
    for(let j=0;j<60;j++){
      const z=j*.5-15,b=z+.5;
      for(const s of sides){
        for(let i=0;i<10;i++){
          const q=section(s,z,i),r=section(s,b,i);
          face(q,r,section(s,b,i+1),section(s,z,i+1),i>=6&&i<=8?plating:paint[i]);
          if(i===3)line(q,r,edge);
        }
        const rail=(t,h)=>hull(s,t,sheer(t)+h,.98);
        if(j===59)line(rail(b,0),rail(b,.19),steel);
        line(rail(z,0),rail(z,.19),steel);
        for(const h of [.09,.19])line(rail(z,h),rail(b,h),steel);
        if(j%2===0&&j>3&&j<54){
          const y=.951+(sheer(z)-1.16)*.74,x=width(z);
          spar([s*(x-.018),y,z],[s*(x+.022),y,z],.075,light);
          spar([s*(x+.022),y,z],[s*(x+.027),y,z],.055,j%9?glass:brass);
        }
      }
      const deck=(s,t,k)=>hull(s,t,sheer(t),k);
      face(deck(-1,z,.94),deck(1,z,.94),deck(1,b,.94),deck(-1,b,.94),plank);
      for(const s of sides)face(deck(s,z,.94),deck(s,z,1),deck(s,b,1),deck(s,b,.94),edge);
    }
    for(let i=0;i<10;i++)face(section(-1,-15,i),section(1,-15,i),section(1,-15,i+1),section(-1,-15,i+1),paint[i]);
    fenced([hull(-1,-15,sheer(-15),.98),hull(1,-15,sheer(-15),.98)]);
    // Close the keel for low camera angles and reflections.
    for(let j=-15;j<15;j+=.5)
      face(section(-1,j,0),section(1,j,0),section(1,j+.5,0),section(-1,j+.5,0),red);
  }
  // Stepped citadel, bridge wings and glazed observation decks.
  function deck(y,z,w,h,d,taper=1){
    block(0,y,z,w,h,d,steel,.23,taper);
    const a=w*taper,b=d*taper;
    block(0,y+h-.06,z,a+.13,.06,b+.13,dark,.22);
    block(0,y+h,z,a+.18,.055,b+.18,0x647b88,.22);
    const roof=y+h+.056;
    for(const s of sides){
      const x=s*(a/2-.05);
      line([x,roof,z-b*.5+.22],[x,roof,z+b*.5-.22],edge);
      for(let i=1;i<b-1;i++)line([x,roof,z-b/2+i],[x*.72,roof,z-b/2+i],edge);
    }
    for(const s of sides){
      for(let i=1;i<Math.floor(b/.38);i++)
        block(s*((a+w)*.25+.012),y+h*.46,z-b*.5+i*.38,.034,.106,.16,glass);
      for(let i=1;i<Math.floor(a/.31);i++)
        block(-a*.5+i*.31,y+h*.46,z+s*((b+d)*.25+.014),.19,.11,.035,glass);
    }
  }
  deck(1.16,-.48,3.36,.56,12.3);
  deck(1.77,-.35,2.61,.48,9.5);
  deck(2.3,2.28,2.05,.63,2.66,.92);
  deck(2.98,2.27,1.68,.59,1.86);
  // Swept bridge with an overhanging gallery. The glass follows the angled facets.
  function bridge(y,z,w,d,h){
    const loop=(level,s)=>[[0,1],[.63,.87],[1,.45],[1,-.57],[.69,-1],[-.69,-1],[-1,-.57],[-1,.45],[-.63,.87]]
      .map(([x,r])=>[x*w*s,y+level*h,z+r*d*s]);
    const floor=loop(0,1.12),walk=loop(.13,1.12);
    skin(floor,walk,dark);lid(floor,dark);lid(walk,steel);
    const sill=loop(.47,.91),rim=loop(.89,.976);
    skin(loop(.13,.97),sill,light,.43,1,true);
    skin(sill,rim,glass,.22,1.1);
    const roof=loop(1,1.045);
    skin(loop(.89,1.045),roof,edge);
    lid(loop(.89,1.045),dark);lid(roof,steel);
    for(let i=0;i<rim.length;i++){
      const next=(i+1)%rim.length;
      const along=(ring,t)=>ring[i].map((v,k)=>v+(ring[next][k]-v)*t);
      const n=Math.ceil(Math.hypot(rim[i][0]-rim[next][0],rim[i][2]-rim[next][2])/.216);
      for(let j=0;j<n;j++){
        const pt=(t,a)=>along(sill,t).map((v,k)=>v+a*(along(rim,t)[k]-v)+(k===1?0:(v-(k?z:0))*.006));
        face(pt(j/n,0),pt((j+.14)/n,0),pt((j+.14)/n,1),pt(j/n,1),light);
        face(pt((j+.14)/n,.46),pt((j+1)/n,.62),pt((j+1)/n,1),pt((j+.14)/n,1),j%3===0?0x417185:0x345264);
      }
      line(sill[i],sill[next],brass);
      line(roof[i],roof[next],light);
    }
    for(const s of sides){
      const x=s*(w+.17);
      block(x,y,z-.08,.6,.135,.74,edge,.14);
      fenced([[x-s*.13,y+.136,z-.43],[x+s*.255,y+.136,z-.37],[x+s*.255,y+.136,z+.21],[x-s*.13,y+.136,z+.28]]);
      for(const a of [-.31,.16]){
        const q=z+a;
        face([s*w*.62,y-.42,q],[x+s*.17,y,q],[s*w*.62,y,q],null,edge);
      }
      post(x,y+.135,z-.13,.054,.18,dark);
      spar([x,y+.36,z-.21],[x,y+.38,z-.055],.116,edge,.14,12);
      spar([x,y+.38,z-.056],[x,y+.38,z-.045],.108,0xc5d6ce,.108,12);
    }
  }
  bridge(3.61,2.43,1.12,.87,.54);
  bridge(4.15,2.46,.82,.72,.48);
  deck(2.3,-3.46,1.58,.69,1.8);
  for(const [z,y] of [[2.5,4.62],[-3.55,3.04]]){
    post(0,y,z,.465,.081,edge);
    post(0,y+.08,z,.42,.27,steel);
    post(0,y+.24,z,.43,.041,dark);
    block(0,y+.33,z,1.35,.26,.53,light,.09);
    for(const s of sides){
      block(s*.65,y+.3,z,.18,.28,.42,dark);
      block(s*.51,y+.44,z+.267,.159,.084,.042,glass);
      block(s*.36,y+.58,z,.18,.074,.28,edge,.03);
    }
    post(0,y+.59,z,.123,.112,steel);
  }
  // Paired raked funnels, tripod masts and stays.
  for(const [z,h] of [[.19,4.39],[-1.96,4.01]]){
    const sidesN=24;
    const rim=(y,r)=>Array.from({length:sidesN},(_,j)=>[r*Math.cos(j*2*Math.PI/sidesN),y,z-(y-2.3)*.16+r*Math.sin(j*2*Math.PI/sidesN)]);
    const tube=(a,b,r,col)=>skin(rim(a,r),rim(b,r),col,.7,1,b-a>.4);
    for(const y of [2.81,3.06,3.26])tube(y,y+.025,.572,edge);
    tube(2.3,h-.41,.56,steel);tube(2.29,2.56,.65,edge);skin(rim(2.56,.65),rim(2.56,.55),edge);
    tube(h-.72,h-.59,.573,brass);
    const centre=z-(h-2.3)*.16;
    // Recessed soot-dark throat with rolled rim and grille.

    const lip=rim(h+.13,.608),bore=rim(h+.13,.486),base=rim(h-.325,.486);
    skin(rim(h-.435,.595),lip,0x233442);skin(rim(h-.435,.595),rim(h-.435,.54),dark);
    skin(lip,bore,edge);skin(base,bore,0x131619);lid(base,0x101417);
    for(let i=-4;i<=4;i++){
      const x=i*.102,d=Math.sqrt(.49*.49-x*x);
      line([x,h+.125,centre-.02-d],[x,h+.125,centre-.02+d],black);
      line([-d,h+.125,centre-.02-x],[d,h+.125,centre-.02-x],black);
    }
    for(const s of sides){
      for(const k of [-1,1])spar([s*.594,2.56,z+k*.11-.04],[s*.594,h-.42,centre+.067+k*.11],.013,light,.013,5);
      for(let j=0;j<12;j++){
        const y=2.6+j*.101,t=z-(y-2.3)*.16;
        if(y<h-.42)line([s*.6,y,t-.11],[s*.6,y,t+.11],steel);
      }
    }

  }
  for(const [z,h] of [[1.36,7.12],[-4.21,5.63]]){
    spar([0,2.3,z],[0,h,z-.42],.119,dark,.038);
    for(const s of sides){
      spar([s*.81,2.3,z-.48],[0,h-1.62,z-.28],.076,steel,.043);
      line([0,h-.3,z-.4],[s*1.53,1.8,z-1.42]);
      line([0,h-.05,z-.42],[s*1.1,h-1.06,z-.35]);
    }
    for(const [v,w] of [[h-1.69,.81],[h-1.06,1.21],[h-.55,.65]]){
      spar([-w,v,z-.33],[w,v,z-.33],.034,dark);
      for(const s of sides)line([s*w,v,z-.33],[s*.39,3.07,z]);
    }
    post(0,h-1.77,z-.31,.4,.11,light);
    post(0,h,z-.42,.065,.083,brass);
  }
  cable([0,6.64,.97],[0,5.49,-4.61],.25,steel);
  for(let i=0;i<8;i++){
    const q=i=>[.13*Math.sin(i),5.54-i*.033+.045*Math.sin(i*1.15),-4.62-i*.18];
    const down=i=>{const v=q(i);v[1]-=.64-.038*i;return v;};
    face(q(i),down(i),down(i+1),q(i+1),i===2?0xe8cd92:0xb43228);
  }
  // Faceted silhouettes, recessed collars and roof hatches.
  function mount(x,y,z,s,f,large){
    const part=(a,b,d,w,h,l,col,k,t)=>block(x+a*s,y+b*s,z+d*s,w*s,h*s,l*s,col,k*s,t);
    post(x,y,z,s*.91,s*.43,edge,20);
    post(x,y+.36*s,z,s*.945,s*.09,dark,20);
    part(0,.45,0,1.92,.72,1.82,steel,.32,.85);
    part(0,1.17,0,1.66,.053,1.56,steel,.28,1);
    if(large){
      for(const side of sides){
        const roof=(a,d)=>[x+side*a*s,y+1.226*s,z+f*d*s];
        line(roof(.46,-.694),roof(.46,.694),edge);
        for(const r of [.41,.47])line(roof(0,r),roof(.63,r),r>.45?edge:light);
        part(side*.595,1.222,-.31,.163,.081,.3,edge,.039,1);
        for(const t of [-.46,-.18,.1,.38])line([x+side*.94*s,y+.56*s,z+t*s],[x+side*.825*s,y+1.16*s,z+t*s],edge);
        line([x+side*.933*s,y+.68*s,z-.54*s],[x+side*.933*s,y+.68*s,z+.54*s],light);
      }
      part(0,1.28,-.36,.52,.018,.319,steel,.044,1);
    }
    part(0,1.22,-f*.36,.64,.06,.43,edge,.06,1);
    for(const a of (large?[-.485,0,.485]:[-.36,.36])){
      const point=d=>[x+a*s,y+(.801+d*.105)*s,z+f*d*s];
      spar(point(.74),point(1.29),s*.193,dark,s*.137);
      spar(point(1.26),point(3.33),s*.122,edge,s*.085);
      spar(point(3.31),point(3.44),s*.096,dark);
      spar(point(3.44),point(3.45),s*.063,black);
    }
  }
  for(const f of sides){
    mount(0,1.17,f>0?8.02:-9.1,1,f,true);
    mount(0,1.79,f>0?5.42:-6.12,.96,f,true);
    for(const z of [-4.49,-1.47,1.17,3.91])mount(f*1.91,1.18,z,.39,Math.sign(z),false);
    for(const z of [-2.86,-.12,2.78]){
      for(const dz of [-.486,.486]){
        block(f*1.52,1.74,z+dz,.44,.09,.085,dark);
        spar([f*1.38,1.78,z+dz],[f*1.48,2.45,z+dz],.032,steel);
        spar([f*1.48,2.45,z+dz],[f*1.84,2.54,z+dz],.032,light);
        line([f*1.84,2.54,z+dz],[f*1.66,2.09,z+dz]);
      }
      const shell=(y,w,l)=>[[0,1],[.74,.78],[1,.39],[1,-.48],[.73,-.92],[0,-1],[-.73,-.92],[-1,-.48],[-1,.39],[-.74,.78]].map(([a,b])=>[f*1.638+a*w,y+.062*b*b,z+b*l]);
      const keel=shell(1.875,.115,.59),lip=shell(2.12,.244,.713),inner=shell(2.12,.204,.67);
      block(f*1.64,1.772,z,.36,.111,1.04,edge,.055);
      skin(keel,shell(2.035,.23,.68),dark);
      skin(shell(2.035,.23,.68),lip,0xd2d1bb);
      skin(lip,inner,wood);
      skin(shell(2.005,.16,.58),inner,steel);
      lid(shell(2.005,.16,.58),dark);
      for(const d of [-.38,-.14,.11,.36])block(f*1.638,2.086,z+d,.403,.028,.089,wood);
      for(const s of sides)spar([f*1.638+s*.09,2.138,z-.41],[f*1.638+s*.152,2.134,z+.421],.014,brass,.014,5);
    }
    for(const [x,y,z,h] of [[1.03,2.31,2.77,.69],[1.37,1.8,1.39,.54],[1.74,1.16,-5.31,.65],[.86,3,2.12,.66]]){
      for(const s of sides)spar([f*x,y,z+s*.095],[f*x,y+h,z+s*.095],.015,light);
      for(let i=.07;i<h;i+=.092)line([f*x,y+i,z-.095],[f*x,y+i,z+.095],dark);
    }
    for(const z of [1.73,2.12,2.45]){
      block(f*1.016,2.45,z,.055,.27,.185,edge);
      block(f*1.05,2.49,z,.018,.2,.14,dark);
      for(let i=0;i<4;i++)line([f*1.064,2.51+i*.049,z-.067],[f*1.064,2.51+i*.049,z+.067],steel);
    }
    fenced([[f*1.31,2.305,-4.86],[f*1.31,2.305,4.1]],.197,.32);
    for(const z of [-12.8,11.82]){
      const x=f*.53,y=sheer(z),dir=Math.sign(z);
      post(x,y,z,.22,.08,edge);post(x,y+.08,z,.148,.211,dark);
      post(x,y+.26,z,.213,.059,steel);post(x,y+.32,z,.079,.066,brass);
      const point=t=>[x*(1-.26*t),sheer(z+dir*t*1.45)+.059,z+dir*t*1.45];
      const end=point(1);
      block(end[0],end[1]-.112,end[2],.225,.184,.283,edge,.064);
      post(end[0],end[1]+.06,end[2],.091,.04,black);
      for(let j=0;j<13;j++){
        const a=point(j/13),b=point((j+1.4)/13);
        for(const s of sides){
          const q=pt=>[pt[0]+(j%2?0:s*.03),pt[1]+(j%2?s*.036:0),pt[2]];
          spar(q(a),q(b),.016,black,.016,4);
          line(q(a),a,edge);
        }
      }
      for(const k of [-11.7,10.82]){
        const x=f*(width(k)-.35);
        block(x,sheer(k)-.015,k,.22,.077,.55,dark,.038);
        for(const j of [-.145,.145]){
          post(x,sheer(k)+.048,k+j,.071,.145,edge,8);
          post(x,sheer(k)+.17,k+j,.094,.04,dark,8);
        }
      }
    }
    for(const z of [-11,-7.96,7.11,9.69]){
      block(f*.97,sheer(z),z,.46,.14,.65,edge,.06);
      for(let i=-2;i<=2;i++)block(f*.97,sheer(z)+.14,z+i*.105,.39,.023,.046,dark);
    }
  }
  // Rounded platforms tie the upper structures into both ends of the citadel.
  for(const [z,s] of [[5.42,1],[-6.12,-1]]){
    post(0,1.154,z,1.085,.537,steel,24);
    post(0,1.69,z,1.095,.061,dark,24);
    post(0,1.75,z,1.105,.035,edge,24);
    const path=[];
    for(let i=-6;i<=6;i++){
      const a=i*Math.PI/12;
      path.push([1.083*Math.sin(a),1.79,z+s*1.083*Math.cos(a)]);
    }
    fenced(path,.135);
  }
  // Short flights of steps from the weather deck to the gallery.
  function stairs(x,y,z,d,height,n){
    for(const s of sides){
      const a=[x+s*.145,y,z],b=[x+s*.145,y+height,z+d];
      spar(a,b,.024,edge,.024,5);
      line([a[0],y+.21,z],[a[0],y+height+.21,z+d],light);
      for(const k of [0,.5,1])line([a[0],y+height*k,z+d*k],[a[0],y+height*k+.21,z+d*k],steel);
    }
    for(let i=0;i<n;i++)block(x,y+height*(i+1)/n-.025,z+d*(i+.5)/n,.28,.025,Math.abs(d)/n,steel);
  }
  for(const s of sides){
    stairs(s*1.32,1.16,-7.41,.81,.615,7);
    stairs(s*1.21,1.16,6.55,-.89,.615,7);
    stairs(s*1.18,1.775,5.21,-.84,.53,6);
    stairs(s*1.18,1.775,-5.91,.82,.53,6);
    for(const z of [-3.54,-1.76,1.24,3.8]){
      const x=s*1.32;
      block(x,1.79,z,.052,.355,.205,edge,.018);
      block(x+s*.025,1.814,z,.028,.306,.168,steel);
      line([x+s*.044,1.97,z-.044],[x+s*.044,1.97,z+.04],brass);
      for(const h of [1.86,2.05])block(x+s*.042,h,z-.078,.028,.055,.033,dark);
    }
    // Gallery stanchions and braces, interrupted at the tender bays.
    for(const z of [-4.95,-3.72,-2.13,-.89,.76,1.9,3.54,4.25]){
      block(1.31*s,1.773,z,.097,.526,.06,edge);
      face([1.33*s,1.78,z],[1.64*s,1.78,z],[1.33*s,2.17,z],null,steel);
    }
    for(const z of [-1.04,.9]){
      const x=s*.895;
      post(x,2.301,z,.19,.143,edge);
      block(x,2.44,z,.27,.29,.28,steel,.03);
      for(let k=0;k<4;k++)block(x,2.5+k*.055,z,.318,.028,.31,dark,.025);
      block(x,2.726,z,.33,.044,.34,steel,.02);
    }
  }
  // An open-work signal yard, catenaries and pennants.
  for(const [z,y] of [[1.06,5.46],[-4.51,3.97]]){
    const ring=[];
    for(let j=0;j<=12;j++){
      const a=Math.PI*j/6;
      ring.push([.394*Math.cos(a),y,z+.394*Math.sin(a)]);
    }
    fenced(ring,.173);
    for(const s of sides){
      spar([0,y-.56,z],[s*.36,y,z],.022,edge,.022,5);
      for(const dz of [-.123,.123])line([s*.12,y,z+dz],[s*.067,y+1.41,z+dz],steel);
      for(let i=0;i<15;i++){
        const x=s*(.12-i*.0035);
        line([x,y+i*.091,z-.123],[x,y+i*.091,z+.123],edge);
      }
    }
  }
  for(const s of sides){
    cable([s*1.15,6.06,1.03],[s*1.15,4.57,-4.54],.27,edge);
    cable([s*.63,6.57,1.03],[s*.63,5.08,-4.54],.14,edge);
    cable([0,6.94,.95],[s*1.31,2.345,4.08],.11,edge);
    line([1.15*s,6.06,1.03],[s*.614,3.68,1.32],edge);
    for(let j=0;j<4;j++){
      const y=5.88-j*.343,x=s*(1.15-(6.06-y)*.226),z=1.03+(6.06-y)*.121;
      const a=[x,y,z],b=[x-.054*s,y-.238,z+.029],d=[x+s*.092,y-.079,z-.41],e=[x+s*.101,y-.258,z-.41];
      const col=[0xe5b64f,0xa43d2d,0xe5dfc5,0x35506c][s<0?j:3-j];
      const mid=[(x+d[0])/2,y-.15,z-.205];
      face(a,d,mid,null,col);face(d,e,mid,null,col);face(e,b,mid,null,col);
      face(a,mid,b,null,j%2?0x30455c:0xe7d7b9);line(a,b,light);
    }
  }
  for(let i=0;i<=9;i++){
    const x=(i-4.5)*.137;
    line([x,6.62,.987],[x,6.93,.987],dark);
  }
  for(let i=0;i<=3;i++)line([-.622,6.62+i*.1,.987],[.622,6.62+i*.1,.987],edge);
  for(const x of [-.623,.623])spar([0,6.53,1],[x,6.62,.987],.02,dark,.02,5);
  // Bow crest and recessed hawse cheeks follow the actual plating flare.
  for(const s of sides){
    const mark=(z,y)=>[s*(width(z)+.013),sheer(z)-y,z];
    for(const [z,h] of [[12.37,.395],[-13.17,.42]]){
      const loop=(r,x)=>Array.from({length:12},(_,j)=>{
        const a=j*Math.PI/6,q=mark(z+r*Math.sin(a)*1.2,h+r*Math.cos(a));
        q[0]+=s*x;return q;
      });
      skin(loop(.184,0),loop(.15,.042),edge);
      skin(loop(.15,.042),loop(.106,.044),light);lid(loop(.106,.044),black);
      spar(mark(z,.34),mark(z-.08,.71),.053,dark,.042);
      for(const k of sides){
        spar(mark(z-.08,.698),mark(z+k*.186,.565),.043,dark,.067);
        face(mark(z+k*.26,.593),mark(z+k*.162,.418),mark(z+k*.09,.632),null,edge);
      }
    }
    const crest=(u,v)=>mark(13.99+u,.33+v);
    for(let k=0;k<3;k++){
      const u=.07*k;
      face(crest(-.46+u,-.117+k*.063),crest(.29-u,-.117+k*.063),
        crest(.22-u,-.078+k*.063),crest(-.36+u,-.078+k*.063),brass);
    }
    const q=crest(0,0);q[0]+=.025*s;
    for(let i=0;i<10;i++){
      const star=j=>{
        const a=j*.2*Math.PI,r=j%2?.063:.148;
        const v=crest(r*Math.sin(a),-r*Math.cos(a));v[0]+=.017*s;return v;
      };
      face(q,star(i),star(i+1),null,i%2?0xffd681:0xb67837);
    }
  }
  // Stern light and paired fairleads.
  const aft=sheer(-15);
  for(const s of sides){
    block(s*.42,aft-.41,-15.018,.133,.161,.07,dark,.021);
    block(s*.42,aft-.38,-15.055,.082,.081,.012,brass);
    line([s*.5,aft-.17,-15.01],[s*.5,aft-.76,-15.01],edge);
  }
  spar([0,aft-.07,-14.83],[0,aft+.72,-14.95],.032,edge,.021);
  post(0,aft+.72,-14.95,.044,.081,light,8);
  for(const wire of [false,true]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(wire?lines:p,3));
    geo.setAttribute('color',new T.BufferAttribute(Uint8Array.from(wire?ink:c,x=>Math.round(255*x)),3,true));
    if(!wire){
      geo.setIndex(indices);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const obj=wire?new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true})):
      new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map,flatShading:true,side:T.DoubleSide,roughness:.64,metalness:.21}));
    if(!wire){
      
      obj.material.addEventListener('dispose',()=>map.dispose());
    }
    ship.add(obj);
  }
  return ship;
}
const {sin,cos,PI,exp,pow,abs,min,max,sqrt}=Math;
const tau=2*PI, clamp=x=>min(1,max(0,x));
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function pulse(x,w){return exp(-x*x/(w*w))}
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
const rng=seed(426);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1.94,.3,240);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const live=!!focus?.drawBattle;
const framing=focus?.length>0?28/focus.length:1;
const ship=mode===0&&!live?(showcase??makeBattleshipShowcase()):new T.Group();
scene.add(ship);
const sun=new T.DirectionalLight(0xffebce,2.55),rim=new T.DirectionalLight(0xb3ddff,3.3);
sun.position.set(-8,18,3);rim.position.set(13,7,-4);
const light=new T.PointLight(0xff7325,0,45,1.5);
scene.add(sun,rim,light,new T.HemisphereLight(0xe0efff,0x53657e,1.22));
const fracture={value:0};
ship.traverse(o=>{
  if(!o.material)return;
  o.material.onBeforeCompile=shader=>{
    shader.uniforms.fracture=fracture;
    shader.vertexShader='uniform float fracture;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float h=sign(position.z+.8),a=h*fracture;
      vec2 yz=position.yz+vec2(0.,.8);
      transformed.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*yz+vec2(0.,h*fracture*1.6-.8);
    `);
  };
});
// Periodic wave slopes and turbulence come from the same noise field as the spray.
const N=256,noise=new Float32Array(N*N);
for(let i=0;i<noise.length;i++)noise[i]=rng();
function field(x,y) {
  const i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);
  const pick=(x,y)=>noise[(x&255)+((y&255)<<8)];
  return (1-b)*((1-a)*pick(i,j)+a*pick(i+1,j))+b*((1-a)*pick(i,j+1)+a*pick(i+1,j+1));
}
function turbulence(x,y){
  return field(x,y)*.46+field(2*x,2*y)*.26+field(4*x,4*y)*.16+field(8*x,8*y)*.08+field(16*x,16*y)*.04;
}
const surf=new Uint8Array(N*N*4);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=(x+y*N)*4;
  let v=0;
  for(let a=16;a>=1;a/=2)v+=field(x/a,y/a)*sqrt(a)/11.25;
  surf[k+2]=255*v;surf[k+3]=255;
}
for(let i=0;i<N*N;i++){
  const height=(dx,dy)=>surf[4*(((i+dx)&255)+((i+dy*N)&65280))+2];
  surf[i*4]=255*clamp(.5+(height(1,0)-height(-1,0))/96);
  surf[i*4+1]=255*clamp(.5+(height(0,1)-height(0,-1))/96);
}
const tex=new T.DataTexture(surf,N,N);
tex.wrapS=tex.wrapT=T.RepeatWrapping;
tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
const uniform={clock:{value:0},grain:{value:tex},impact:{value:0},swirl:{value:0},tint:{value:new T.Color()},axis:{value:new T.Vector3()},wake:{value:1}};
uniform.bloodHits={value:Array.from({length:3},()=>new T.Vector4(0,0,0,-1))};
uniform.beastHue={value:0};
const water=new T.Mesh(new T.PlaneGeometry(240,240,180,180),new T.ShaderMaterial({
  uniforms:uniform,
  vertexShader:`
    varying vec3 pos;
    uniform float clock,swirl;
    void main(){
      pos=vec3(position.x,0.,-position.y);
      float r=length(pos.xz);
      pos.y=.12*sin(pos.z*1.27-clock*2.)+.10*sin(pos.x*1.65+.82*pos.z+clock*1.75)
           +swirl*(1.6*exp(-pow(abs(r-12.)/2.8,2.))-5.*exp(-r*r*.023));
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
  fragmentShader:`
    uniform sampler2D grain;
    uniform float clock,impact,swirl,wake;
    uniform vec4 bloodHits[3];
    uniform float beastHue;
    uniform vec3 tint,axis;
    varying vec3 pos;
    float bell(float x){return exp(-x*x);}
    void main(){
      float t=clock;
      vec2 p=pos.xz;
      float r=length(p);
      float a=swirl*(t*1.5-r*.135);
      vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      vec3 n=texture2D(grain,uv*vec2(.013,.021)+t*vec2(.008,.009)).xyz;
      vec3 m=texture2D(grain,uv.yx*vec2(.038,.024)-t*.012+n.rg*.007).xyz;
      vec3 detail=texture2D(grain,uv*.105+t*.021).xyz;
      vec2 slope=n.xy-.5+.45*(m.yx-.5)+.18*(detail.xy-.5);
      vec3 norm=normalize(vec3(slope.x,.86,slope.y));
      vec3 eye=normalize(cameraPosition-pos);
      float sparkle=dot(norm,normalize(eye+normalize(vec3(.8,.5,-.6))));
      float variation=(n.z+.35*m.z+.18*detail.z);
      vec3 col=mix(vec3(.013,.085,.133),vec3(.11,.32,.405),smoothstep(.39,1.2,variation+.42*slope.y));
      col+=vec3(.38,.61,.78)*(pow(max(0.,sparkle),170.)*.85+pow(max(0.,sparkle),19.)*.16);
      col+=vec3(.13,.24,.3)*smoothstep(.84,1.05,variation-.1*slope.x);
      float x=abs(dot(p,axis.xy)),z=dot(p,vec2(-axis.y,axis.x))-axis.z;
      col*=1.-.72*wake*bell(x/3.7)*bell(z/13.);
      float hull=abs(x-2.3+1.9*smoothstep(4.,15.,z)+min(0.,z+7.)*.19);
      float foam=bell(hull/(.51+.5*m.z))*smoothstep(-32.,-10.,z)*(1.-smoothstep(13.,16.,z));
      foam+=.4*bell(x/3.)*(1.-smoothstep(-17.,-12.,z))*smoothstep(-48.,-22.,z);
      float ring=r+(m.z-.5)*1.5;
      float shock=bell((ring-19.*(t-1.24))/.82)+.6*bell((ring-14.*(t-1.44))/1.3);
      float funnel=sin(atan(uv.y,uv.x)*7.-r*.4+variation*5.+t*3.);
      float shade=swirl*bell(r/15.);
      col*=1.-shade*.94;
      col+=tint*(.3+funnel*.26)*swirl*bell((r-11.)/4.)*(.25+detail.z);
      col+=vec3(.52,.78,.84)*(foam*wake+.45*shock*impact+swirl*bell((r-13.)/2.5)*max(0.,funnel))*smoothstep(.44,.91,variation);
      vec2 d=p+4.*slope;
      col+=tint*impact*(.45+1.7*max(0.,slope.x+.5*slope.y))*exp(-.011*dot(d,d));
      col+=tint*impact*.8*bell(dot(d,vec2(.49,.87))/2.5)*bell(r/18.)*max(0.,.7+slope.y);
      if(bloodHits[0].w>0.){
        float density=0.;
        for(int i=0;i<3;i++){
          vec4 hit=bloodHits[i];
          float age=t-hit.w;
          if(age<=0.)continue;
          float spread=1.-exp(-1.26*age);
          vec2 q=p-hit.xz;
          float dist=length(q);
          float roll=.48*age+.7*swirl*dist;
          vec2 flow=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q;
          vec3 dye=texture2D(grain,flow*.021+vec2(.04*age,.31*float(i))+.03*m.xy).rgb;
          float boundary=spread*(8.6+8.*(dye.b-.5)+4.*(m.b-.5)+2.*(detail.b-.5));
          float d=length(q+spread*(slope*3.+(dye.rg-.5)*4.));
          float front=1.-smoothstep(.38*boundary,1.24*boundary+.01,d);
          float landing=smoothstep(.025,.28,age-.033*hit.y);
          density+=front*landing*(.54+.65*dye.b)*(1.-.8*smoothstep(1.3,5.5,age));
        }
        // Same teal and violet sea dye as the campaign, biased by species.
        float band=smoothstep(-.4,.6,(n.b-.5)*1.6+.44*slope.y+beastHue*.36);
        vec3 ichor=mix(vec3(.055,.86,.77),vec3(.61,.38,.96),band);
        float veil=1.-exp(-1.7*density);
        col=mix(col,ichor*(.51+.68*col.g+.34*slope.y)+.39*col,veil);
        col+=ichor*veil*.4*smoothstep(.64,.88,detail.b+.23*slope.x);
      }
      gl_FragColor=vec4(mix(col,vec3(.36,.51,.58),smoothstep(36.,128.,r)),1.);
    }`
}));
water.frustumCulled=false;
scene.add(water);
// The effect layer is projected through the same lens as the hull. All motion is a function of time.
const W=1440,H=742;
function project(point){
  const p=point.project(camera);
  return [(p.x+1)*W/2,H/2-p.y*W/(2*aspect)];
}
function at(x,y,z){return project(ship.localToWorld(V(x,y,z)))}
function surface(x,y,z){return project(V(x,y,z))}
const specs=[
  {light:0xff7629,water:0xff872d,peak:1.57},
  {light:0x8cbaff,water:0x7daaff,peak:1.47},
  {light:0x31ffcf,water:0x32dbad,peak:1.65}
];
const dust=Array.from({length:890},()=>({a:rng()*tau,d:rng(),h:rng(),r:rng(),s:rng(),b:rng()}));
function glow(x,y,r,color,strength,ratio=1){
  if(strength<=.002||r<1)return;
  g.save();g.translate(x,y);g.scale(1,ratio);g.globalCompositeOperation='lighter';
  g.globalAlpha=clamp(strength);
  const halo=g.createRadialGradient(0,0,0,0,0,r);
  halo.addColorStop(0,color);halo.addColorStop(.28,color+'85');halo.addColorStop(1,color+'00');
  g.fillStyle=halo;g.fillRect(-r,-r,2*r,2*r);g.restore();
}
function stroke(points,color,width,alpha){
  g.globalAlpha=clamp(alpha);g.strokeStyle=color;g.lineWidth=width;g.beginPath();
  points.forEach(([x,y])=>g.lineTo(x,y));g.stroke();g.globalAlpha=1;
}
function cloud(index,fire){
  const image=document.createElement('canvas'),size=144;
  image.width=image.height=size;
  const c=image.getContext('2d'),pixels=c.createImageData(size,size);
  const key=index*11.2;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/size-.5,y=j/size-.5,d=sqrt(x*x+y*y);
    const f=turbulence(x*5+key,y*5+3);
    const density=clamp(1.12-d*2.45+1.7*(f-.5));
    const a=smooth(.01,.5,density)*(1-smooth(.38,.5,d));
    const v=clamp(density*.62+f*.64-.08+y*.3);
    const rgb=fire?[255*clamp(v*2.4),255*smooth(.21,.9,v),231*smooth(.65,1.1,v)]:
      [28+66*f-32*y,31+72*f-33*y,38+80*f-38*y];
    pixels.data.set([...rgb,Math.floor(255*a)],(i+j*size)*4);
  }
  c.putImageData(pixels,0,0);return image;
}
const smoke=Array.from({length:5},(_,i)=>cloud(i,false)),fire=Array.from({length:5},(_,i)=>cloud(i,true));
function puff(image,x,y,r,angle,opacity){
  if(opacity<.005||r<1)return;
  g.save();g.globalAlpha=clamp(opacity);g.translate(x,y);g.rotate(angle);
  g.drawImage(image,-r,-r,2*r,2*r);g.restore();
}
function spray(x,y,t,size,offset,green=false){
  if(t<=0||t>1.65)return;
  for(let i=0;i<142;i++){
    const p=dust[i+offset],age=t-p.d*.15;
    if(age<0)continue;
    const dx=cos(p.a)*size*(45+210*p.s);
    const dy=-size*(105+390*p.h)+sin(p.a)*115;
    const X=x+dx*age,Y=y+age*(dy+355*age);
    if(Y>y+age*sin(p.a)*120+12)continue;
    stroke([[X,Y],[X-dx*.023,Y-(dy+710*age)*.023]],green?'#a2ffeb':'#dcfaff',1+p.r*3,(1-age*.68)*p.b*.86);
  }
  for(let i=0;i<12;i++){
    const p=dust[i+offset],age=t-p.r*.26;
    if(age<=0)continue;
    const r=size*(28+70*p.s)*sqrt(age);
    g.globalCompositeOperation='screen';
    puff(smoke[i%5],x+cos(p.a)*age*size*165,y-(1-exp(-age*4))*size*75*p.s,r,p.a,.48*(1-age));
    g.globalCompositeOperation='source-over';
  }
}
function impactCloud(x,y,t,size,offset){
  if(t<0||t>3.2)return;
  const rise=1-exp(-4*t);
  for(let i=0;i<20;i++){
    const p=dust[offset+i];
    const age=t-.24*p.d;
    if(age<=0)continue;
    const rad=size*(32+96*p.b)*sqrt(min(1.8,age*2.6));
    const X=x+rise*size*cos(p.a)*(24+p.h*90)+t*t*23;
    const Y=y-size*rise*(40+p.d*112)+size*sin(p.a)*52-age*size*55;
    puff(smoke[i%5],X,Y,rad*1.2,p.a+age*.45,.93*smooth(2.9,.82,age));
  }
  glow(x,y,335*size,'#ff6012',.84*pulse(t-.1,.47));
  for(let i=0;i<22;i++){
    const p=dust[offset+i],age=t-p.s*.18;
    if(age<=0)continue;
    const X=x+size*rise*cos(p.a)*(15+p.r*88)+age*15;
    const Y=y-size*rise*(10+p.d*118)+size*sin(p.a)*43-age*size*50;
    puff(fire[i%5],X,Y,(35+p.h*80)*size*sqrt(min(1,age*5)),p.a-age*.75,smooth(.49+p.b*.84,.12,age));
  }
  glow(x,y-36*size,190*size,'#ffb430',1.3*pulse(t-.19,.5));
  glow(x,y,265*size,'#ffb863',pulse(t,.14),.14);
  for(let i=0;i<170;i++){
    const p=dust[offset+i],age=t-p.r*.09;
    if(age<0)continue;
    const speed=(.2+.85*p.h)*size;
    const vx=cos(p.a)*640*speed,vy=sin(p.a)*510*speed-223*size;
    const X=x+vx*age,Y=y+vy*age+315*age*age;
    if(Y>y+78)continue;
    const tail=.004+(.034+p.s*.068)*exp(-age*4);
    const fade=clamp((1.55*p.b+.32-age)*2);
    if(i%7===0){
      g.save();g.translate(X,Y);g.rotate(p.a+age*(3+13*p.h));g.globalAlpha=fade;
      g.fillStyle='#372a23';g.fillRect(-3,-1,3+10*p.r,2+4*p.s);
      g.fillStyle='#ffb344';g.fillRect(-3,-1,4+7*p.r,1);g.restore();
    }else stroke([[X-vx*tail,Y-(vy+630*age)*tail],[X,Y]],'#ff7d17',2,fade*.72);
    if(i%7)stroke([[X,Y],[X-vx*tail*.6,Y-(vy+630*age)*tail*.6]],'#fff5aa',1.3,fade);
  }
}
const salvoTimes=[.92,1.15,1.38];
const hitSites=[null,[[-3,.6,2],[3,.6,2],[0,3.45,0]],[[-4,.66,0],[4,.82,0],[0,1.12,0]],null];
// Fixed jets follow world-space arcs, including when scrubbing backwards.
function bloodSpray(pos,age,index){
  if(age<0||age>1.65)return;
  const dye=mode===1?'#c398f1':'#6ce6d3';
  g.save();g.lineCap='round';
  const yaw=mode===1?[2.9,.2,1.6][index]:[4.45,1.32,3.1][index];
  const point=V(),tail=V();
  for(let j=0;j<235;j++){
    const p=dust[index*235+j],u=age-p.s*.155;
    if(u<0)continue;
    const a=yaw+(j%7-3)*.81+(p.d-.5)*.72;
    const speed=6+15*p.h,vy=2+10*p.r,land=(vy+sqrt(vy*vy+52*pos.y))/26;
    const vx=cos(a)*speed,vz=sin(a)*speed;
    if(u>land){
      if(u-land<.19&&j%4===0){
        const r=(u-land)*52;
        arc(...surface(pos.x+vx*land,0,pos.z+vz*land),r,0,tau,'#92d9ec',1.6,.7-r*.07,.64)
      }
      continue
    }
    const v=max(0,u-(.006+.043*p.b)*exp(-2.45*u));
    point.set(pos.x+vx*u,pos.y+vy*u-13*u*u,pos.z+vz*u);
    tail.set(pos.x+vx*v,pos.y+vy*v-13*v*v,pos.z+vz*v);
    const [X,Y]=project(point),[A,B]=project(tail);
    const width=(1.6+6*p.b*p.b)*(.5+.5*exp(-2*u)),alpha=.91*smooth(.03,.17,u);
    stroke([[A,B],[X,Y]],j%5?dye:'#8aa7e3',width,alpha);
    if(j%3===0)stroke([[X,Y],[(X+A)/2,(Y+B)/2]],'#e4fcff',width*.38,alpha*.8)
  }
  g.restore();
}
function barrage(t){
  for(const [i,z] of [-8,7,0].entries()){
    const hit=salvoTimes[i],age=t-hit;
    // Evaluate the target at impact time so seeking and playback agree.
    const world=hitSites[mode]?uniform.bloodHits.value[i]:null;
    const [x,y]=world?project(V(world.x,world.y,world.z)):at(0,1.4,z);
    if(age<0&&age>-.65){
      const f=-age/.65,dx=820-i*195;
      const X=x-dx*f,Y=y-570*f-80*sin(f*PI);
      glow(X,Y,52,'#ff8120',1);
      stroke([[X,Y],[X-dx*.24,Y-150]],'#ff6417',12,.4);
      stroke([[X,Y],[X-dx*.18,Y-115]],'#ffe49a',4,1);
    }
    if(t<2.1)glow(x,y,155,'#ff6721',.34*pulse(age+.07,.18));
    const [sx,sy]=world?surface(world.x,0,world.z):surface(0,0,z);
    if(world)impactCloud(x,y,age*1.28,i===2?1:.68,160*i);
    else impactCloud(sx,sy-25,age,i===2?1.36:.81,160*i);
    spray(sx,sy+8,age-.03,i===2?1.06:.6,300+i*75);
    if(world)bloodSpray(world,age,i);
  }
}
const rig=new T.Group(),caseBody=new T.Group(),lid=new T.Group(),sling=new T.Group();
scene.add(rig);rig.add(caseBody,sling);caseBody.add(lid);lid.position.set(0,1,-1.55);
const bronze=0xd09546, oak=0x965026,steel=0x355367,black=0x142732;
const cube=new T.BoxGeometry(),mats=new Map();
function mat(col){
 if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,metalness:col===oak?.05:.29,roughness:.5}));
 return mats.get(col)
}
function box(parent,x,y,z,w,h,d,color){
 const obj=new T.Mesh(cube,mat(color));obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
}
function rod(parent,a,b,r,col){
 const dir=b.clone().sub(a),obj=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),10),mat(col));
 obj.position.lerpVectors(a,b,.5);obj.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());parent.add(obj);return obj
}
function ring(parent,x,y,z,r,t,col){
 const m=new T.Mesh(new T.TorusGeometry(r,t,8,32),mat(col));parent.add(m);m.position.set(x,y,z);return m
}
box(caseBody,0,-.97,0,5,.25,3.2,black)
for(const side of [-1,1]){
 for(let i=0;i<4;i++){
  box(caseBody,0,-.7+.48*i,side*1.52,5,.45,.18,oak);
  box(caseBody,side*2.44,-.7+.48*i,0,.18,.45,3,oak)
 }
 for(const x of [-2.4,-1.56,1.56,2.4]){
  box(caseBody,x,0,side*1.65,.24,2.2,.14,bronze)
  for(const y of [-.68,.72])box(caseBody,x,y,side*1.76,.105,.105,.09,black)
 }
 for(const y of [-1,1])box(caseBody,0,y,side*1.62,5.18,.18,.25,bronze)
 for(const y of [-1,1])box(caseBody,side*2.5,y,0,.19,.18,3.2,bronze)
 for(const z of [-1.36,1.36])rod(sling,V(2.4*side,.65,z),V(0,4.5,0),.065,0xb3b6af)
}
for(let i=0;i<7;i++)box(lid,0,.35,.23+i*.45,5.04,.56,.43,oak)
for(const x of [-2.4,-1.56,1.56,2.4])box(lid,x,.38,1.56,.24,.75,3.28,bronze)
box(lid,0,.28,3.17,5.14,.53,.15,bronze)
box(lid,0,0,3.25,.64,.92,.16,black)
box(caseBody,0,.18,1.68,1.2,1.24,.21,black).rotation.z=.785
ring(caseBody,0,.2,1.83,.45,.07,bronze);box(caseBody,0,.2,1.87,.16,.66,.08,bronze)
box(caseBody,0,.3,1.87,.45,.1,.08,bronze)
const beam=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xffe299}));beam.scale.set(4.77,.1,2.96);beam.position.y=.9;caseBody.add(beam);
ring(sling,0,4.9,0,.43,.14,bronze)
for(let i=0;i<36;i++){let link=ring(sling,0,5.5+i*.52,0,.22,.066,0xb4b8b2);link.scale.y=1.7;link.rotation.y=i%2?1.16:-.35}
box(sling,0,5.4,0,.78,.87,.6,steel)
const brass='#ffdc8b',ice='#95fff3',white='#fff5da';
function arc(x,y,r,start,end,col,line,alpha,ratio=1){
 if(r<=0)return;g.save();g.globalAlpha=clamp(alpha);g.strokeStyle=col;g.lineWidth=line;g.beginPath();g.ellipse(x,y,r,r*ratio,0,start,end);g.stroke();g.restore()
}
function label(s,x,y,size,color,font='system-ui'){
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(s,x,y)
}
function reward(x,y,r,t,accent,idx,round=false){
 if(r<1)return;const w=(atlas?.width||0)/5,h=(atlas?.height||0)/2;
 g.save();g.translate(x,y);g.beginPath()
 if(round)g.arc(0,0,r,0,tau);else{let a=r*.16;g.moveTo(-r+a,-r);g.lineTo(r,-r);g.lineTo(r,r-a);g.lineTo(r-a,r);g.lineTo(-r,r);g.lineTo(-r,-r+a);g.closePath()}
 g.shadowColor='#010b16';g.shadowBlur=24;g.fillStyle='#041628';g.fill();g.shadowBlur=0;
 g.strokeStyle='#041628';g.lineWidth=14;g.stroke();g.strokeStyle=accent;g.lineWidth=6;g.stroke();g.clip()
 if(typeof atlas==='function')atlas(g,idx,r);
 else if(atlas?.naturalWidth)g.drawImage(atlas,w*(idx%5)+2,h*Math.floor(idx/5)+2,w-4,h-4,-r,-r,2*r,2*r);
 let d=r*(3.9*t-1.75);const shine=g.createLinearGradient(d-40,0,d+48,35);shine.addColorStop(0,'#fffee400');shine.addColorStop(.5,'#fffee48c');shine.addColorStop(1,'#fffee400');g.fillStyle=shine;g.fillRect(-r,-r,r*2,r*2);
 g.restore()
}
function flash(x,y,u,accent){
 if(u<0)return;
 for(let i=0;i<95;i++){
 const p=dust[i],age=u-p.r*.22;if(age<0)continue;
 const f=1-exp(-age*3),r=(80+264*p.d)*f,a=p.a;
 const X=x+cos(a)*r,Y=y+sin(a)*r+128*age*age-105*age;
 stroke([[X,Y],[X+cos(a)*20*(1-f),Y+sin(a)*20*(1-f)]],accent,1+p.h*3,smooth(1.2,.22,age)*p.s);
 }
 glow(x,y,410,accent,pulse(u-.14,.18),.12);glow(x,y,210,accent,.88*pulse(u-.16,.25))
}


// Reuse the original hull and animal models, with review-only deterministic poses.
const beasts=live||mode!==1&&mode!==2?[{root:new T.Group()},{root:new T.Group()}]:(()=>{
const battleMesh=true;
// Local Y up. Whale swims towards +X, octopus faces +Z. Parts keep separate transforms.
const V=(...v)=>new T.Vector3(...v), C=hex=>new T.Color(hex), TAU=2*Math.PI;
const {cos,sin,pow,abs,sqrt,exp,PI}=Math;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const pulse=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
function group(parent,name){
  const g=new T.Group(); g.name=name; parent.add(g); return g;
}
function mat(color,shine=36,spec=0x455461){
  return new T.MeshPhongMaterial({color,shininess:shine,specular:spec,side:T.DoubleSide});
}
function mesh(parent,geom,m,name=''){
  const o=new T.Mesh(geom,m);parent.add(o);o.name=name;return o;
}
const orbGeo=battleMesh?new T.SphereGeometry(1,8,5):new T.SphereGeometry(1,16,12);
function orb(parent,p,r,m,name){
  const o=mesh(parent,orbGeo,m,name);o.position.copy(p);o.scale.set(...r);return o;
}
const skinFlush={value:0},submergedSkin={value:false};
// Stable skin coordinates. The flecks, pores and healed scratches deform with the surface.
function skinFinish(cephalopod){
  let seed=cephalopod?718:141;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
  for(let i=0;i<pixels.data.length;i+=4){
    const v=214+rand()*23;
    pixels.data.set([v,v,v,255],i);
  }
  ctx.putImageData(pixels,0,0);
  // Broken pigment islands at three scales, baked once. Repeat across the
  // UV boundaries so the throat and mantle do not have a painted seam.
  for(let i=0;i<340;i++){
    const x=rand()*1024,y=rand()*512,size=5+rand()**2*43;
    const tone=rand()<.56?(cephalopod?'#53243660':'#122d4236'):(cephalopod?'#eed5aa64':'#c0e1d967');
    for(let j=0;j<24;j++){
      const a=rand()*TAU,d=rand()*size,r=size*(.035+.23*rand()),px=x+d*cos(a),py=y+.68*d*sin(a);
      ctx.fillStyle=tone;
      for(const ox of [0,px<512?1024:-1024])for(const oy of [0,py<256?512:-512]){
        if(px+ox<-2*r||px+ox>1024+2*r||py+oy<-r||py+oy>512+r)continue;
        ctx.beginPath();ctx.ellipse(px+ox,py+oy,r*(cephalopod?1.18:1.9),r,0,0,TAU);ctx.fill();
      }
    }
  }
  for(let n=0;n<5200;n++){
    const x=rand()*1024,y=rand()*512,r=.4+pow(rand(),5)*(cephalopod?7:3);
    ctx.beginPath();ctx.ellipse(x,y,r*(cephalopod?1.2:1.8),r,rand()*.5,0,TAU);
    ctx.fillStyle=rand()<.55?'#47313147':'#ffffe694';ctx.fill();
    if(cephalopod&&r>4){ctx.strokeStyle='#48272277';ctx.lineWidth=.8;ctx.stroke()}
  }
  if(!cephalopod)for(let n=0;n<35;n++){
    const x=rand()*1024,y=rand()*512;
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.moveTo(x,y+j*3);ctx.quadraticCurveTo(x+17,y+j*3+1,x+34+rand()*18,y+j*3+8);
      ctx.lineWidth=.45+rand();ctx.strokeStyle='#fffddb96';ctx.stroke();
    }
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
  if(battleMesh){
    const m=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,
      bumpMap:map,bumpScale:cephalopod?.023:.014,
      specular:cephalopod?0x35232b:0x242f34,shininess:cephalopod?22:28});
    m.customProgramCacheKey=()=>cephalopod?'mantleWet':'whaleWet';
    m.onBeforeCompile=shader=>{
      shader.uniforms.submergedSkin=submergedSkin;shader.uniforms.skinFlush=skinFlush;
      shader.fragmentShader='uniform bool submergedSkin; uniform float skinFlush;\n'+shader.fragmentShader;
      // The same pigment coordinates follow the bent arm and the detached
      // skin. Break up the specular lobe without animating the UVs.
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        vec3 pores=texture2D(map,vMapUv*vec2(1.63,2.37)+vec2(.19,.36)).rgb;
        float oil=smoothstep(.64,.99,pores.g*.4+texture2D(map,vMapUv).g*.6);
        material.specularShininess*=mix(.62,2.15,oil);
        material.specularStrength*=.42+.58*oil;
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eyeDir=normalize(vViewPosition);
        float fresnel=pow(1.0-clamp(dot(normal,eyeDir),0.0,1.0),3.0);
        vec3 skyDir=reflect(-eyeDir,normal);
        float sheen=smoothstep(0.53,0.97,skyDir.y+0.21*skyDir.x);
        float glint=pow(max(0.0,dot(skyDir,normalize(vec3(-0.44,0.64,0.61)))),54.0);
        outgoingLight*=.78+.26*pores;
        outgoingLight+=vec3(.43,.68,.76)*(fresnel*.135+.038*sheen+.094*glint)*(.26+.74*oil);
        #ifdef MANTLE
          outgoingLight*=mix(vec3(.96,.96,1.),vec3(1.25,.88,.79),max(0.,skinFlush)*(1.-.55*oil));
        #endif
        outgoingLight=mix(outgoingLight,vec3(.39,.50,.58)*dot(outgoingLight,vec3(.25,.58,.17)),max(0.,-skinFlush));
        #include <opaque_fragment>
        if(submergedSkin)gl_FragColor.a=.25;`);
    };
    if(cephalopod)m.defines={MANTLE:1};
    return m;
  }
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:cephalopod?.028:.013,
    roughness:cephalopod?.46:.40,vertexColors:true,side:T.DoubleSide});
}
const wet=skinFinish(false),mantle=skinFinish(true);
const seal=mat(0xffffff,22,0x416678);seal.vertexColors=true;
const black=mat(0x08111c,58), ivory=mat(0xffe9b8),gold=mat(0xff9d36,38,0xffcf66);
gold.emissive.setHex(0x8a390d).multiplyScalar(.38);
const violet=mat(0x392c50),lip=mat(0x593856), ink=mat(0x13293b),pale=mat(0xb3c9c2);
const light=mat(0x6daea3);light.emissive.setHex(0x137b71);
function curve(parent,pts,r,m,name){
  const steps=battleMesh?Math.max(6,Math.ceil(pts.length*.46)):Math.max(18,pts.length*2);
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),steps,r,battleMesh?4:7),m,name);
}
// Batch fixed details only within their own breakable section.
function batchDetails(piece){
  if(!battleMesh)return;
  const groups=new Map();
  piece.updateMatrixWorld(true);
  piece.traverse(o=>{
    if(o.geometry!==orbGeo||o.isInstancedMesh)return;
    if(!groups.has(o.material))groups.set(o.material,[]);
    groups.get(o.material).push(o);
  });
  const inv=piece.matrixWorld.clone().invert(),matrix=new T.Matrix4();
  for(const [material,items] of groups){
    if(items.length<2)continue;
    const instances=new T.InstancedMesh(orbGeo,material,items.length);
    items.forEach((o,i)=>{
      instances.setMatrixAt(i,matrix.multiplyMatrices(inv,o.matrixWorld));
      if(o.parent.userData.lids)o.parent.userData.lids.push({instances,i,rest:matrix.clone()});
      o.removeFromParent();
    });
    piece.add(instances);
  }
}
function grid(parent,n,k,m,name,reverse=false){
  const g=new T.BufferGeometry(),count=(n+1)*k;
  g.userData.rings=n;g.userData.sides=k;
  const uv=new T.BufferAttribute(new Float32Array(count*2),2);
  for(let i=0;i<=n;i++)for(let j=0;j<k;j++)uv.setXY(i*k+j,i/n,.5+.49*sin(TAU*j/k));
  g.setAttribute('uv',uv);
  for(const attr of ['position','color'])g.setAttribute(attr,new T.BufferAttribute(new Float32Array(count*3),3));
  const indices=[];
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=i*k+j,b=i*k+(j+1)%k;
    indices.push(a,a+k,b,b,a+k,b+k);
  }
  g.setIndex(reverse?indices.reverse():indices);
  const obj=mesh(parent,g,m,name);obj.frustumCulled=false;
  return g;
}
function done(g){
  g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals();
}
function paint(g,i,p,c){
  g.attributes.position.setXYZ(i,p.x,p.y,p.z);g.attributes.color.setXYZ(i,c.r,c.g,c.b);
}
// Smooth table of axial stations. Each row gives distance, centre offset, two radii.
function station(table,x){
  const i=Math.max(0,table.findLastIndex(row=>row[0]<=x));
  const b=table[i],c=table[i+1];if(!c)return b;
  const a=table[i-1]||b,d=table[i+2]||c,h=c[0]-b[0],t=clamp((x-b[0])/h);
  return b.map((v,j)=>mix(v,c[j],t*t*(3-2*t))+h*t*(1-t)*
    ((1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-v)/(d[0]-b[0])));
}
const baleen=[
  [-6.35,.04,.045,.13],[-5.97,.03,.24,.38],[-5.45,.01,.30,.26],[-4.4,.03,.50,.37],
  [-3.4,.06,.78,.62],[-2,.14,1.07,.99],[-.6,.18,1.34,1.25],[1,.10,1.53,1.52],
  [2.4,-.01,1.54,1.55],[3.5,-.12,1.41,1.39],[4.5,-.17,1.18,1.19],
  [5.45,-.21,.92,.95],[6.1,-.19,.57,.64],[6.37,-.14,.26,.32],[6.43,-.14,.015,.025]
];
const bell=[
  [-.54,0,.09,.09],[-.2,0,1.15,1.12],[.65,0,1.75,1.54],[1.54,.02,1.60,1.42],
  [2.23,-.03,1.78,1.54],[2.73,-.14,1.61,1.43],[3.42,-.32,1.86,1.70],
  [4.08,-.50,1.82,1.66],[4.9,-.71,1.49,1.32],[5.5,-1,.98,.84],[5.94,-1.38,.39,.37],[6.06,-1.62,.012,.02]
];
function grain(x,y){
  return sin(x*6.8+sin(7*y))*sin(y*9+2*x)*.44+sin(15*x-13*y)*.22+
    sin(31*x+4*sin(y*7))*sin(24*y+cos(x*11))*.34;
}
function surface(whale,row,a,r=1){
  const [s,h,u,v]=row;
  if(whale){
    const pleats=pulse(.4,2.8,5.6,6.4,s)*smooth(-.06,-.58,sin(a));
    const fold=1+.017*pleats*cos((battleMesh?14:38)*a+.7*s)+.002*grain(s,3*a);
    return V(s,h+sin(a)*u*r*fold,cos(a)*v*r*fold);
  }
  const flute=pulse(2.55,3.75,5.65,6.1,s);
  const bulge=1+.056*flute*sin(10*a+s*.67)+.012*grain(s,a*2);
  return V(-u*sin(a)*r*bulge,s,h+v*cos(a)*r*bulge);
}
function skin(whale,s,a){
  const v=sin(a),side=cos(a),noise=grain(s*.38+.08*side,side*.76+v*.83);
  const mottling=grain(s*.17+.07*noise+.06*v,side*.53+v*.72+.05*sin(2*s));
  if(whale){
    const chin=smooth(-.18,-.36,v+.10*sin(2*s)+noise*.12);
    const col=C(0x142a36).lerp(C(0x709395),clamp(.51-.43*v+.065*noise+.11*mottling));
    col.lerp(C(0xc1d7ca),chin*.95);
    const groove=pulse(.4,2.8,5.6,6.4,s)*smooth(-.06,-.58,v)*pow(.5-.5*cos((battleMesh?14:38)*a+.7*s),2);
    col.multiplyScalar(.94+.075*noise+.08*mottling-.47*groove);
    const spots=smooth(.5,.91,mottling)*smooth(-.42,.0,v);
    return col.lerp(C(0x91aca8),spots*.12);
  }
  const crest=sin(10*a+s*.67),band=smooth(.0,1,crest)*pulse(2.55,3.2,5.8,6.1,s);
  const col=C(0x231b31).lerp(C(0x95506b),clamp(.43+.29*noise+.33*band+.15*mottling));
  col.lerp(C(0x6fd6c6),smooth(.16,.82,mottling)*.85*band);
  return col.multiplyScalar(.95+.30*noise);
}
// The wounds here are art studies in material coordinates, with finite depth and scalloped rims.
// Gameplay must supply actual impact position, incident direction, energy and damaged volume.
function makeBody(parent,isWhale,start,end,name){
  const n=Math.ceil((end-start)*(battleMesh?6:14)),k=battleMesh?40:96,g=grid(parent,n,k,isWhale?wet:mantle,name);
  g.userData.span=[start,end];
  const rows=[],samples=[];
  for(let i=0;i<=n;i++){
    const s=mix(start,end,i/n),row=station(isWhale?baleen:bell,s);rows.push(row);
    for(let j=0;j<k;j++){
      const a=TAU*j/k,p=surface(isWhale,row,a);
      g.attributes.uv.setXY(i*k+j,s*(isWhale?.073:.125)+.069*cos(a),.5+.42*sin(a)+.08*cos(a+.8*s));
      paint(g,i*k+j,p,skin(isWhale,s,a));
      if(s>(isWhale?-.56:1.54)&&s<(isWhale?2.93:3.75))
        samples.push({idx:i*k+j,s,a:a>PI?a-TAU:a,row});
    }
  }
  done(g);
  const base=g.attributes.position.array.slice(),colors=g.attributes.color.array.slice();
  let prev='';
  function scar(w){
    const key=w?[w.id,w.level,w.travel].join():'';
    if(prev===key)return;
    prev=key;
    g.attributes.position.array.set(base);g.attributes.color.array.set(colors);
    if(w)for(const {idx,s,a,row} of samples){
      const x=s-w.s,y=(a-w.a)*row[3];
      const across=y*cos(w.tilt)-x*sin(w.tilt),along=x*cos(w.tilt)+y*sin(w.tilt);
      const delta=along-clamp(along,-w.length/2,w.length*(w.travel-.5));
      const fuzz=grain(s*2,a*4);
      const d=Math.hypot(delta/w.rx,across/w.ry)*(1+w.rag*fuzz);
      if(d>1.56)continue;
      const sink=clamp((1-d)*2.4)*w.depth*(.98+.09*fuzz),edge=.044*exp(-((d-1)**2)/.023);
      const p=surface(isWhale,row,a,1+w.level*(edge-sink));
      const c=new T.Color().fromArray(colors,3*idx);
      const tint=sectionColor(clamp(d),a*3+s,isWhale);
      if(d>1.05)tint.setHex(0x385572);
      c.lerp(tint,w.level*smooth(1.56,1.03,d));
      paint(g,idx,p,c);
    }
    done(g);
  }
  return {scar,mesh:parent.children.at(-1)};
}
function sectionColor(r,a,whale){
  const band=clamp(.49+.27*sin(a*7+r*9)+.19*cos(a*13-r*15));
  const c=C(whale?0x3269af:0x6451b1).lerp(C(whale?0x52eadc:0xe0a2ff),band);
  c.lerp(C(0x293565),1-smooth(.04,.41,r));
  return c.lerp(C(0xb9fff2),.73*smooth(.76,1,r));
}
function eye(parent,p,scale,angle,oct=false){
  const g=group(parent,'眼');g.position.copy(p);g.rotation.y=angle;g.scale.setScalar(scale);
  orb(g,V(),[.55,.43,.25],oct?lip:ink,'眼眶');
  orb(g,V(0,0,.09),[.45,.32,.25],black,'眼窝');
  orb(g,V(0,0,.20),[.32,.264,.18],gold,'虹膜');
  orb(g,V(0,0,.31),oct?[.258,.076,.098]:[.155,.176,.09],black,'瞳孔');
  orb(g,V(.07,.096,.38),[.033,.033,.033],ivory,'高光');
  return g;
}
// Sculpted tapered hydrofoils with closed upper and lower surfaces.
function fin(parent,side,table,axis,name){
  const n=battleMesh?20:52,k=battleMesh?12:30,g=grid(parent,n,k,wet,name,axis==='y'?false:side>0);
  for(let i=0;i<=n;i++){
    const u=i/n,[d,x,r,h,y]=station(table,u*table.at(-1)[0]);
    for(let j=0;j<k;j++){
      const a=TAU*j/k,dx=r*cos(a)*(1+.035*cos(40*u)),height=h*sin(a);
      const p=axis==='y'?V(x+dx,d,y+height):V(x+dx,y+height,side*d);
      const grainVal=grain(u*6.2,2*cos(a)+sin(a));
      const c=C(0x25394a).lerp(C(0xb6d4cc),clamp((axis==='y'?0:.18-.44*sin(a))+
        smooth(.74,1,u)*.44+.21*grainVal+.15*pow(abs(cos(a)),8)));
      c.multiplyScalar(.91+.14*grainVal);
      paint(g,i*k+j,p,c);
    }
  }
  done(g);return parent.children.at(-1);
}
function whaleModel(scene){
  const root=group(scene,'覆舟鲸'),front=group(root,'胸段'),rear=group(root,'腰段'),tail=group(rear,'尾柄');
  const headBody=makeBody(front,true,-.6,6.43,'头胸与喉褶'),backBody=makeBody(rear,true,-4.4,-.6,'背腰'),base=makeBody(tail,true,-6.35,-4.4,'尾根');
  fin(rear,1,[[.8,-2.23,.88,.24,0],[1.22,-2.15,.61,.18,0],[1.68,-2.5,.28,.094,0],[1.92,-2.92,.02,.008,0]],'y','背鳍');
  const flukes=[],fins=[],eyes=[];
  for(const side of [1,-1]){
    flukes.push(fin(tail,side,[[0,-5.99,.32,.20,0],[.36,-6.14,.72,.27,.01],[1.24,-6.46,.79,.19,.08],[2.09,-6.92,.48,.13,.28],[2.82,-7.47,.018,.02,.53]],'z','尾叶'));
    fins.push(fin(front,side,[[1,1.87,.50,.26,-.39],[1.6,1.76,.63,.21,-.56],
      [2.3,1.25,.59,.17,-.89],[3.1,.52,.50,.12,-1.14],[3.89,-.55,.32,.08,-1.19],[4.31,-1.24,.015,.02,-1.1]],'z','长胸鳍'));
    const lid=eye(front,V(3.49,.018,side*1.35),.37,side>0?.21:PI-.21);
    lid.userData.lids=[];eyes.push(lid);
    const jaw=[];
    for(let i=0;i<=46;i++){
      const u=i/46,s=mix(3.58,6.42,u),row=station(baleen,s);
      const a=-.18+.52*sin(u*PI*.71);
      const p=surface(true,row,a,1.008);p.z*=side;jaw.push(p);
    }
    curve(front,jaw,.045,black,'颌线');
    curve(front,jaw.map(p=>p.clone().add(V(0,-.071,0))),.035,pale,'下颌缘');
    for(let i=0;i<13;i++){
      const u=i/13,s=mix(3.75,6.31,u);
      const p=surface(true,station(baleen,s),.49+.17*sin(u*3),.995);p.z*=side;
      const r=.061+.031*cos(i*2);orb(front,p,[r*1.5,r,r],pale,'吻丘');
    }
    orb(front,V(2.88,1.415,side*.16),[.25,.032,.077],ink,'呼吸孔').rotation.y=side*.31;
  }
  batchDetails(front);
  // Cancel the child rotation at a connected ring and blend into the swimming stroke.
  function joint(body,x,width){
    const geom=body.mesh.geometry,pos=geom.attributes.position,rest=pos.array.slice();
    const rings=[];
    for(let i=0;i<pos.count;i+=geom.userData.sides){
      const weight=smooth(x-width,x,rest[3*i]);
      if(weight)rings.push([i,weight]);
    }
    return angle=>{
      for(const [i,w] of rings){
        const a=-w*angle,c=cos(a),s=sin(a);
        for(let j=i;j<i+geom.userData.sides;j++){
          const dx=rest[3*j]-x,y=rest[3*j+1];
          pos.setXYZ(j,x+c*dx-s*y,s*dx+c*y,rest[3*j+2]);
        }
      }
      pos.needsUpdate=true;geom.computeVertexNormals();
    };
  }
  const waist=joint(backBody,-.6,1.11),peduncle=joint(base,-4.4,.78);
  function hinge(g,x,a){g.rotation.z=a;g.position.set(x-x*cos(a),-x*sin(a),0)}
  function pose(t,cut,d,stroke=1){
    const limp=cut==='trunk'?d:0,weak=cut==='tail'?d:0;
    const motion=stroke*(1-Math.max(limp,weak));
    hinge(rear,-.6,.12*sin(3*t)*motion+.17*limp);
    hinge(tail,-4.4,.31*sin(3*t-.97)*motion+.38*weak);
    waist(rear.rotation.z);peduncle(tail.rotation.z);
    for(let i=0;i<2;i++)fins[i].rotation.x=(1-i*2)*(.10*sin(t*2)*motion+.21*limp);
  }
  return {root,pose,scar:headBody.scar,front,fins,flukes,eyes,bodies:[headBody.mesh,backBody.mesh,base.mesh]};
}

// One continuous centreline per arm. The two halves share the frame at the witness cut.
const body=new T.Group();
if(mode===1&&showcase){body.add(showcase);scene.add(body)}
return [{root:body},mode===2?whaleModel(scene):{root:new T.Group()}]
})();
const train=live||mode!==3?{root:new T.Group()}:(()=>{
const submergedLayer=1,raycastHull=T.Mesh.prototype.raycast,hullRanges=()=>{};
const world=m=>m.getWorldPosition(new T.Vector3());
function piece(parent,geo,color,x,y,z){const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);parent.add(m);return m}
function box(p,c,x,y,z,a,b,d){return piece(p,new T.BoxGeometry(a,b,d),c,x,y,z)}
const {meta,buffer}=window.createBlindbow({T,salvageRig:true});
const V=(...a)=>new T.Vector3(...a),{sin,cos,atan2,abs,exp,PI}=Math;
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const forward=a=>V(sin(a),0,cos(a)),side=a=>V(cos(a),0,-sin(a));
const angle=a=>atan2(sin(a),cos(a));
const sternIndex=meta.positions.length-1,scale=1.04*1.5;
const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.19,side:T.DoubleSide});
const castings=new Map();
function casting(n){
  if(castings.has(n.p[0]))return castings.get(n.p[0]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,...n.p),3));
  g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(new Int16Array(buffer,...n.n),v=>v/16384),3));
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(buffer,...n.c),3,true));
  g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,...n.i),1));
  if(n.skin){
    const w=new Uint8Array(buffer,...n.skin),ids=new Uint8Array(w.length*2),weights=new Float32Array(ids.length);
    for(let i=0;i<w.length;i+=2){
      ids[i*2]=w[i];ids[i*2+1]=w[i]+1;
      weights[i*2]=w[i+1]/255;weights[i*2+1]=1-weights[i*2];
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  }
  g.computeBoundingSphere();castings.set(n.p[0],g);
  return g;
}
function gunCasting(){
  if(castings.has('gun'))return castings.get('gun');
  const jig=new T.Group();
  // Keep the flared muzzle, recessed bore and breech ring. At combat
  // distance the truck wheels and rope sit underneath a few pixels of oak.
  const profile=[[0,-.46],[.14,-.33],[.14,-.26],[.12,.14],[.13,.20],
    [.085,.60],[.11,.69],[.11,.73],[.065,.73],[.06,.54],[0,.54]];
  const barrel=piece(jig,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),10),0x363a37,0,.474,-.015);
  barrel.rotation.x=PI/2-.045;
  const muzzle=new T.Object3D();muzzle.position.y=.73;barrel.add(muzzle);
  box(jig,0x714728,0,.18,-.04,.44,.14,.64);
  for(const x of [-.15,.15])box(jig,0xa76c3c,x,.337,-.04,.075,.21,.55);
  piece(jig,new T.CylinderGeometry(.38,.38,.21,12),0x424948,0,-.06,0);
  piece(jig,new T.CylinderGeometry(.41,.41,.07,12),0xc08542,0,.071,0);
  jig.updateMatrixWorld(true);
  const p=[],n=[],c=[],idx=[],v=V();
  jig.traverse(m=>{
    if(!m.isMesh)return;
    const a=m.geometry.attributes,base=p.length/3,mat=m.material.color;
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(m.matrixWorld);p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,i).transformDirection(m.matrixWorld);n.push(v.x,v.y,v.z);
      c.push(mat.r,mat.g,mat.b);
    }
    const ix=m.geometry.index;
    for(let i=0;i<(ix?.count??a.position.count);i++)idx.push(base+(ix?ix.getX(i):i));
  });
  const g=new T.BufferGeometry();
  for(const [name,values] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  g.setIndex(idx);g.computeBoundingSphere();
  g.userData.muzzle=world(muzzle);
  castings.set('gun',g);return g;
}
function installBattery(node,parts){
  if(!node.i||node.i===sternIndex){node.guns=[];return}
  const g=gunCasting();
  node.guns=[-1,1].map(sign=>{
    const mountSide=sign<0?'port':'starboard';
    const gun=new T.Mesh(g,steel);
    gun.raycast=raycastHull;
    gun.name=mountSide+'Gun';gun.layers.enable(submergedLayer);
    gun.scale.setScalar(.64);
    gun.position.set(sign*1.21,.49,0);
    gun.rotation.y=sign*PI/2;
    const muzzle=new T.Object3D();gun.add(muzzle);muzzle.position.copy(g.userData.muzzle);
    gun.userData={station:node.i,mountSide,sign,home:gun.position.clone(),joint:0,wear:0,original:g,
      muzzle,carriage:new T.Object3D(),reload:.52+(node.i*7%17)*.14,shots:0};
    node.obj.add(gun);node.pieces[gun.name]=gun;parts.push(gun);
    return gun;
  });
}
function assemble(){
  const group=new T.Group(),parts=[],bones=[],links=[];
  const nodes=meta.positions.map((z,i)=>{
    const obj=new T.Group();obj.scale.setScalar(scale);group.add(obj);
    return {obj,i,pieces:{},flood:[0,0],leak:[0,0],velocity:V(),roll:0,z};
  });
  for(const n of meta.meshes){
    const g=casting(n),m=n.skin?new T.SkinnedMesh(g,steel):new T.Mesh(g,steel);
    if(n.skin){
      meta.bones.forEach((p,i)=>{
        const bone=new T.Bone();bone.position.fromArray(p);
        if(i)bone.position.sub(V(...meta.bones[i-1]));
        (i?bones[i-1]:m).add(bone);bones.push(bone);
      });
      m.bind(new T.Skeleton(bones));m.frustumCulled=false;
    }else{
      m.raycast=raycastHull;
      if(n.id==='bow')hullRanges(g);
    }
    m.position.fromArray(n.at);m.name=n.id;
    m.layers.enable(submergedLayer);
    const node=nodes[n.parent];
    const joint=n.id==='tongue'?n.parent+1:['fork','pin','leftJaw','rightJaw'].includes(n.id)?n.parent:0;
    m.userData={station:n.parent,home:m.position.clone(),joint,wear:0,original:g};
    node.obj.add(m);node.pieces[n.id]=m;parts.push(m);
  }
  for(const node of nodes)installBattery(node,parts);
return {nodes,group};}const {nodes,group}=assemble();
scene.add(group);group.scale.setScalar(.54);
return {root:group,nodes}
})();
const roots=[ship,beasts[0].root,beasts[1].root,train.root];
const cranes=[rig,rig.clone(),rig.clone()];
for(const c of cranes)scene.add(c);
function animalPose(root,t){
 const dive=smooth(.98,3.24,t);
 root.rotation.order='YXZ';
 if(mode===1){
  root.scale.setScalar(1.66);root.rotation.set(.38*dive,-.83+.5*dive,.16*dive);
  root.position.set(0,.65+.2*sin(3*t)-12*dive,0);
 }else{
  root.scale.setScalar(2.04);
  root.rotation.set(1.55*smooth(.69,2.45,t),-1.36,.12+.2*sin(t*2)-.46*dive);
  root.position.set(0,.1+1.55*sin(PI*smooth(.1,1.7,t))-10*dive,1.5*smooth(.1,2.4,t));
 }
}
const hitPose=new T.Object3D();
function animalHit(point,t){
 animalPose(hitPose,t);
 return hitPose.localToWorld(V(...point));
}
function draw(t){
 const isShip=mode===0,oct=mode===1,whale=mode===2,seg=mode===3;
 const dive=smooth(.98,3.24,t),fade=smooth(2.38,3.8,t),step=smooth(.1,2.4,t);
 const kick=isShip?pulse(t-1.06,.21):seg?.34*pulse(t-1.56,.3):.22*pulse(t-1.6,.25);
 const yaw=1.04+.11*step+.15*fade,pitch=(oct?.89:seg?.91:.58)+.09*step+(oct||seg?-.45:-.14)*fade;
 const range=(seg?55:oct?48:44)+(seg?-9:oct?-2:2)*fade+kick;
 camera.position.set(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(range);
 const aim=V(.09*kick*sin(t*79),.82+1.58*fade,.12*kick*cos(t*71));
 const match=live?1-T.MathUtils.smootherstep(t,.32,1.13):0;
 const scale=!live?1:isShip?framing:seg?1:(oct?1.66:2.04)/focus.hull.scale.x;
 camera.aspect=live?focus.aspect:aspect;
 camera.fov=32;
 if(match&&focus.offset){
   camera.fov=T.MathUtils.lerp(32,focus.lens,match);
   camera.position.lerp(focus.offset.clone().multiplyScalar(scale),match);
   aim.multiplyScalar(1-match);
 }
 camera.updateProjectionMatrix();
 camera.lookAt(aim);camera.updateMatrixWorld();
 roots.forEach((r,i)=>r.visible=i===mode&&t<3.65);
 const root=roots[mode];root.rotation.order='YXZ';
 if(isShip){
  ship.position.set(0,.1*sin(t*4)-12*dive,(-1+1.7*step)*(1-match));
  ship.rotation.set(.24*dive+match*(focus?.hull.rotation.x??0),0,.04*sin(4*t)+.41*dive+.04*kick+match*(focus?.hull.rotation.z??0));
  fracture.value=.54*smooth(1.33,2.7,t)
 }else if(oct){
  animalPose(root,t);
  // Live encounters use the actual dying rig, settlements use the cached Tripo hull.
 }else if(whale){
  animalPose(root,t);
  if(!live)beasts[1].pose(t,null,0,1-dive)
 }else if(!live){
  train.nodes.forEach(({obj,i,z})=>{
    const a=smooth(.73+.049*i,2.47+.051*i,t),s=i%2?1:-1;
    obj.position.set(2.55*sin(z*.22+t*.62)+s*5*a,.09*sin(i+t*4)-a*7,1.56*(z+7.4)+a*(8-i)*.72);
    obj.rotation.set(s*.58*a,.35*cos(z*.22+t*.62)+s*.42*a,s*1.24*a,'YXZ')
  })
 }
 root.updateMatrixWorld(true);
 const power=isShip?kick+1.46*pulse(t-1.55,.54):seg?.52*pulse(t-1.45,.48):.25*pulse(t-1.95,.78);
 uniform.axis.value.set(1,0,0);uniform.wake.value=(1-dive)*(isShip?1:.38);
 uniform.clock.value=t;uniform.swirl.value=(isShip||seg?.19:.47)*dive*(1-fade);
 uniform.impact.value=power;uniform.tint.value.setHex(isShip||seg?0xff8d28:0x44dfe1);
 light.color.copy(uniform.tint.value);light.position.set(-3,5,0);light.intensity=power*112;
 uniform.bloodHits.value[0].w=-1;
 if(oct||whale){
   uniform.beastHue.value=oct?1:-1;
   hitSites[mode].forEach((site,i)=>{
     const hit=animalHit(site,salvoTimes[i]);
     uniform.bloodHits.value[i].set(hit.x,hit.y,hit.z,salvoTimes[i]);
   });
   const burst=salvoTimes.reduce((v,h)=>v+pulse(t-h-.045,.135),0);
   light.color.lerp(new T.Color(0xff872c),clamp(burst*2));
   light.position.y=8;light.intensity+=burst*175;
   uniform.tint.value.copy(light.color);uniform.impact.value+=burst*.74;
 }
 const spots=cranes.map((c,i)=>{
   const delay=.22*i,u=t-2.93-delay,up=smooth(0,1.22,u),show=smooth(1.12,1.6,u);
   const side=(i-1)*12.05,depth=2.95;
   const lower=smooth(-.84,-.08,u);
   c.visible=u>-.84;
   c.children[1].position.y=14*(1-lower);
   c.children[1].rotation.z=.055*sin(u*7)*lower*(1-up);
   c.children[1].children.slice(0,4).forEach(rope=>rope.visible=lower>.96);
   c.rotation.y=-yaw+.16*sin(i*3+1)+.13*cos(4*u)*up;
   c.rotation.z=.084*sin(u*5+i)*exp(-max(0,u-.7)*1.3);
   c.position.set(side*cos(yaw)-depth*sin(yaw),-6.9+10.45*up+.35*sin(7*u)*up-1.07*show,side*sin(yaw)+depth*cos(yaw));
   c.scale.setScalar(1.49);return {x:side,u,up,show,base:surface(c.position.x,0,c.position.z),center:project(c.position.clone())}
 });
 // Project FX onto the live scene until impact. Only dissolve the sea once
 // the target starts sinking, never two differently posed copies of a boss.
 const seaMix=live?smooth(1.48,2.64,t):1;
 if(seaMix<1){
   focus.drawBattle(focus,camera,scale,t);
   g.drawImage(renderer.domElement,0,0,W,H);
 }
 if(seaMix>0){
   renderer.render(scene,camera);
   g.globalAlpha=seaMix;
   g.drawImage(renderer.domElement,0,0,W,H);
   g.globalAlpha=1;
 }
 if(!seg)barrage(t);
 if(seg)for(const [i,k] of [0,6,12,16].entries()){
   const p=live?focus.nodes[k].obj.getWorldPosition(V()).sub(focus.target).applyAxisAngle(camera.up,-focus.bearing):
     train.nodes[k].obj.position.clone().multiplyScalar(.54);
   p.y=0;
   const u=t-.84-k*.048;
   impactCloud(...project(p),u,.53,i*175);
   spray(...project(p),u-.16,.64,60*i)
 }
 if(oct||whale){
   const [x,y]=surface(0,0,0);
   for(let k=0;k<4;k++){
     const age=t-.83-.38*k;
     if(age>0&&age<1.66)for(let j=0;j<92;j++){
       const p=dust[92*k+j],r=45+age*172+25*p.s+9*sin(7*p.a+age*3);
       const sx=x+cos(p.a)*r,sy=y+sin(p.a)*r*sin(pitch);
       glow(sx,sy,12+16*p.b,'#96eafa',p.h*.42*smooth(1.62,.08,age)*smooth(0,.3,age),.55)
     }
   }
   for(let i=0;i<8;i++){
     const a=i*PI/4,r=oct?6.8:8.6;
     spray(...surface(cos(a)*(oct?r:2.7),0,r*sin(a)),t-.78-.17*i,.53+.24*cos(i*2),i*77,true)
   }
   for(const p of dust.slice(0,155)){
     const v=(t-1.25-p.r*1.37);
     if(v>0&&v<1.3)arc(x+cos(p.a)*p.b*387,y+sin(p.a)*p.b*147-v*67,1+3*p.d,0,tau,'#baf9ff',1.4,sin(v*PI/1.3)*.68)
   }
 }
 if(isShip||seg)for(let k=0;k<3;k++)spray(...surface(-1,0,(k-1)*9),t-1.98-k*.14,.78,165*k);

 const vignette=g.createRadialGradient(720,370,105,720,370,845);vignette.addColorStop(0,'#00122400');vignette.addColorStop(1,'#010b18cd');
 g.globalAlpha=live?smooth(0,.65,t):1;
 g.fillStyle=vignette;g.fillRect(0,0,W,H);g.globalAlpha=1;
 for(const [i,{u,base,center}] of spots.entries()){
   if(u<.22){spray(...base,u+.28,.38,i*168);continue}
   const [x,y]=center;
   spray(...base,u-.49,.98,203*i);
   for(let j=0;j<96;j++){
     const q=dust[j+125*i],dt=(u+q.r*.49)%.49,h=base[1]-y-44;
     if(h<0||dt*dt*980>h)continue;
     stroke([[x+q.s*208-104,y+44+dt*dt*980],[x+q.s*208-104,y+51+dt*dt*1050]],'#dafbff',2,.89*smooth(2.09,1.1,u)*q.d)
   }
   for(let j=0;j<3;j++){
     const d=u-.56-.16*j;if(d>0)arc(...base,86+d*92,0,tau,ice,2,.63*smooth(1.34,.01,d),.5)
   }
   const a=u-1.03,k=smooth(0,.45,a);if(k<=0)continue;
   // Move from each actual crane to an equal third of the reward frame.
   const cx=x+(W*(i+.5)/3-x)*k,cy=y+(H*.5-y)*k;
   glow(cx,cy,155,brass,pulse(a-.12,.22),.28)
   flash(cx,cy,a,brass);
   const radius=219*(k+.033*pulse(a-.35,.09));
   reward(cx,cy,radius,a,brass,loot[i]);
   g.save();
   g.globalAlpha=smooth(.24,.42,a);
   g.translate(cx+radius-31,cy-radius+31);
   for(const [size,color] of [[18,'#dcf7ff'],[16,'#062039'],[13,fresh[i]?'#44f6af':'#ffbc50']]){
     g.beginPath();g.arc(0,0,size,0,tau);g.fillStyle=color;g.fill();
   }
   if(!fresh[i]){g.beginPath();g.arc(0,0,7,0,tau);g.fillStyle='#062039';g.fill();}
   g.restore();
   const show=smooth(.18,.49,a);
   g.save();g.globalAlpha=show;g.translate(cx-radius+22,cy+radius-48+12*(1-show));
   g.lineJoin='round';g.shadowColor='#001020';g.shadowBlur=6;
   g.beginPath();g.rect(2,-12,39,27);g.rect(13,-20,17,8);g.moveTo(2,0);g.lineTo(41,0);
   for(const x of [12,31]){g.moveTo(x,-5);g.lineTo(x,5)}
   g.lineWidth=7;g.strokeStyle='#051d2d';g.stroke();
   g.lineWidth=3.5;g.strokeStyle='#80e0ca';g.stroke();
   const title=items[loot[i]];
   g.font='bold '+(title.length>5?42:47)+'px system-ui';g.textAlign='left';g.textBaseline='middle';
   g.strokeStyle='#061521';g.lineWidth=5;g.strokeText(title,56,0,332);
   g.fillStyle=white;g.fillText(title,56,0,332);
   g.restore()
 }
 const end=smooth(4.73,5.14,t);
 if(end){
   glow(720,652,455,brass,pulse(t-5.08,.26)*.49,.033);
   g.save();g.globalAlpha=end;g.shadowBlur=9;g.shadowColor='#000';label('获得装备  × 3',720,655,39,brass);g.restore();
   for(const s of [-1,1])stroke([[720+s*147,655],[720+s*(147+255*end),655]],brass,2,end*.85)
 }
}

camera.aspect=aspect;camera.updateProjectionMatrix();
return {draw,ship,dispose(){
 const resources=new Set([tex]);
 scene.traverse(o=>{
  if(o.geometry)resources.add(o.geometry);
  if(o.material){
   resources.add(o.material);
   if(o.material.map)resources.add(o.material.map);
  }
 });
 for(const resource of resources)resource.dispose();
 scene.clear();
}};
};
