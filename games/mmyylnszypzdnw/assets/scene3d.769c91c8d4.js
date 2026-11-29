/* Real mesh models, opaque materials, perspective camera and shadow mapping. */
(() => {
  'use strict';
  const T=THREE,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const sphere=new T.SphereGeometry(1,28,20),box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,16);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.56,metalness:0,transparent:false,opacity:1,depthWrite:true,...extra});
  const M={yellow:mat('#ffc72e',{side:T.DoubleSide,fog:false}),cream:mat('#fff0bb'),brown:mat('#756035'),green:mat('#74c750'),black:mat('#111b1c'),white:mat('#fffaf2'),pink:mat('#ef3d83'),purple:mat('#9724cb'),teal:mat('#38dac4'),red:mat('#d83269'),brick:mat('#c57661'),skin:mat('#edb18f'),hair:mat('#332738'),shirt:mat('#e43e75'),shorts:mat('#67d531'),shoe:mat('#fff6dc'),floor:mat('#c62ae0'),blue:mat('#7169dc'),post:mat('#ee2c96'),fence:mat('#292b56',{roughness:.8}),neon:mat('#30ffef',{emissive:'#15cdbc',emissiveIntensity:1.4})};
  function mesh(parent,geo,material,x=0,y=0,z=0,sx=1,sy=1,sz=1){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  const ball=(p,m,x,y,z,sx,sy,sz)=>mesh(p,sphere,m,x,y,z,sx,sy,sz);
  const block=(p,m,x,y,z,sx,sy,sz)=>mesh(p,box,m,x,y,z,sx,sy,sz);
  function bone(parent,a,b,r,material){const start=new T.Vector3(...a),end=new T.Vector3(...b),o=mesh(parent,cylinder,material);o.position.copy(start).add(end).multiplyScalar(.5);o.scale.set(r,start.distanceTo(end),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());return o;}
  function label(text,color='#fff5d6',background='#29445a',width=256){const c=document.createElement('canvas');c.width=width;c.height=64;const cx=c.getContext('2d');cx.fillStyle=background;cx.fillRect(0,0,width,64);cx.fillStyle=color;cx.textAlign='center';cx.font='bold 30px Microsoft YaHei, sans-serif';cx.fillText(text,width/2,44);const tex=new T.CanvasTexture(c),o=new T.Mesh(new T.PlaneGeometry(2.4,.6),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));return o;}
  function makeFrog(){
    const root=new T.Group(),body=new T.Group();root.add(body);
    const profile=[[0,.66],[.39,.66],[.62,.85],[.78,1.18],[.84,1.53],[.79,1.86],[.65,2.14],[.46,2.45],[.37,2.8],[.35,3.1],[.28,3.3],[.12,3.4],[0,3.41]].map(([r,y])=>new T.Vector2(r,y));
    const torso=mesh(body,new T.LatheGeometry(profile,48),M.yellow);torso.scale.z=.82;
    ball(body,M.cream,0,1.58,-.565,.65,.77,.18);
    for(const side of[-1,1]){ball(body,M.green,side*.225,3.12,-.277,.155,.19,.075);ball(body,M.black,side*.225,3.12,-.337,.088,.112,.025);ball(body,M.white,side*.247,3.17,-.36,.025,.03,.012);}
    const mouth=new T.CatmullRomCurve3([new T.Vector3(-.22,2.88,-.34),new T.Vector3(0,2.855,-.382),new T.Vector3(.22,2.88,-.34)]);mesh(body,new T.TubeGeometry(mouth,16,.012,6,false),M.brown);
    const arms=[],legs=[],cheeks=[];
    for(const side of[-1,1]){
      const arm=new T.Group();arm.position.set(side*.63,2.15,0);body.add(arm);ball(arm,M.yellow,side*.13,-.25,-.015,.22,.39,.21);ball(arm,M.yellow,side*.19,-.61,-.06,.18,.32,.18);ball(arm,M.brown,side*.2,-.89,-.08,.16,.21,.13);for(let f=0;f<3;f++)ball(arm,M.brown,side*(.13+f*.055),-1,-.125,.045,.12,.06);arms.push(arm);
      const leg=new T.Group();leg.position.set(side*.36,.88,0);root.add(leg);ball(leg,M.yellow,0,-.34,.01,.24,.52,.25);ball(leg,M.brown,side*.025,-.77,-.12,.24,.105,.33);legs.push(leg);
      const cheek=ball(body,M.yellow.clone(),side*.33,1.15,.39,.42,.47,.39);cheeks.push(cheek);
    }
    return{root,body,arms,legs,cheeks,pose(strength,time,running=false,crouch=0){const s=Math.max(0,strength/170);cheeks.forEach((c,i)=>{const side=i?1:-1,wob=running?Math.sin(time*13+side)*.028:0;c.position.set(side*(.34+s*.35),1.12-crouch*.17,.38+s*.28);c.scale.set(.43+s*.56,.45+s*.26+wob,.4+s*.57);});body.position.y=-crouch*.25+(running?Math.abs(Math.sin(time*13))*.055:Math.sin(time*2)*.018);body.rotation.x=-crouch*.17;arms.forEach((a,i)=>{a.rotation.x=running?Math.sin(time*13+i*Math.PI)*.45:-crouch*.7;a.rotation.z=(i?1:-1)*(.1+crouch*.15);});legs.forEach((l,i)=>{l.position.y=.88-crouch*.07;l.rotation.x=running?Math.sin(time*13+i*Math.PI)*.52:crouch*.32;});}};
  }
  function makeHuman(){
    const root=new T.Group(),body=new T.Group();root.add(body);const legs=[],arms=[],cheeks=[];
    ball(body,M.shirt,0,1.83,0,.35,.52,.24);ball(body,M.skin,0,2.22,0,.18,.18,.16);ball(body,M.skin,0,2.68,0,.245,.32,.245);ball(body,M.hair,0,2.86,.045,.265,.19,.25);ball(body,M.hair,0,3.04,.16,.15,.17,.15);
    ball(body,M.skin,0,2.66,-.25,.06,.09,.08);for(const s of[-1,1]){ball(body,M.white,s*.093,2.73,-.211,.058,.037,.025);ball(body,M.black,s*.093,2.73,-.232,.023,.026,.012);}ball(body,M.red,0,2.54,-.233,.067,.014,.019);
    ball(body,M.skin,0,1.36,0,.27,.16,.22);ball(body,M.shorts,0,1.19,.04,.37,.27,.29);
    for(const side of[-1,1]){const cheek=ball(body,M.shorts,side*.3,1.12,.27,.53,.49,.48);cheeks.push(cheek);
      const leg=new T.Group();leg.position.set(side*.21,1.1,0);root.add(leg);ball(leg,M.skin,0,-.25,0,.16,.35,.18);const shin=new T.Group();shin.position.y=-.51;leg.add(shin);ball(shin,M.skin,0,-.22,.01,.115,.3,.13);ball(shin,M.shoe,0,-.46,-.12,.16,.095,.28);block(shin,M.pink,0,-.51,-.1,.29,.03,.43);legs.push({upper:leg,lower:shin});
      const arm=new T.Group();arm.position.set(side*.32,2.14,0);body.add(arm);ball(arm,M.skin,side*.04,-.25,0,.102,.3,.105);const lower=new T.Group();lower.position.set(side*.07,-.49,0);arm.add(lower);ball(lower,M.skin,0,-.19,0,.084,.24,.09);ball(lower,M.skin,0,-.4,0,.09,.11,.065);arms.push({upper:arm,lower});
    }
    return{root,body,pose(health,time,crouch=1,flying=false){const size=.35+.65*clamp(health/512,0,1);cheeks.forEach((c,i)=>{c.scale.set(.53*size,.49*size,.48*size);c.position.x=(i?1:-1)*.3*size;});body.position.y=-crouch*.32;body.rotation.x=-crouch*.14;legs.forEach((l,i)=>{l.upper.position.y=1.1-crouch*.23;l.upper.rotation.x=-.62*crouch;l.upper.rotation.z=(i?1:-1)*.13*crouch;l.lower.rotation.x=1.16*crouch;});arms.forEach((a,i)=>{a.upper.rotation.x=-.45*crouch+(flying?Math.sin(time*18+i)*1.2:0);a.upper.rotation.z=(i?1:-1)*(flying?1.3:.23);a.lower.rotation.x=-.45*crouch;});}};
  }
  class World3D{
    constructor(canvas){
      this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.outputColorSpace=T.SRGBColorSpace;
      this.scene=new T.Scene();this.scene.background=new T.Color('#d750cc');this.scene.fog=new T.Fog('#63d7d2',33,115);this.camera=new T.PerspectiveCamera(47,450/800,.1,250);
      this.scene.add(new T.HemisphereLight('#e5f4ff','#544061',1.35));this.sun=new T.DirectionalLight('#fff4da',2.7);this.sun.position.set(-6,12,7);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-14,right:14,top:18,bottom:-18,near:.1,far:65});this.sun.shadow.normalBias=.035;this.sun.target.position.set(0,0,-6);this.scene.add(this.sun,this.sun.target);this.fill=new T.DirectionalLight('#a4bcff',.9);this.fill.position.set(7,5,-8);this.scene.add(this.fill);
      this.course=new T.Group();this.arena=new T.Group();this.scene.add(this.course,this.arena);this.arena.visible=false;this.effects=[];this.items=[];
      this.frog=makeFrog();this.scene.add(this.frog.root);this.human=makeHuman();this.arena.add(this.human.root);this.buildCourse();this.buildArena();
      this.resize=()=>{const r=canvas.getBoundingClientRect();this.renderer.setSize(r.width,r.height,false);this.camera.aspect=r.width/r.height;this.camera.updateProjectionMatrix();};new ResizeObserver(this.resize).observe(canvas);this.resize();
    }
    buildCourse(){
      block(this.course,mat('#36e7be'),0,-.95,-50,350,.1,350);block(this.course,M.white,0,-.32,-46,8,.6,120);
      this.tiles=[];for(let i=0;i<61;i++){const tile=block(this.course,mat(i%2?'#e6e7eb':'#fafbff'),0,0,-i*2+10,7.94,.025,1.98);this.tiles.push(tile);}
      for(const s of[-1,1])block(this.course,mat('#ded5ec'),s*4,-.05,-46,.1,.15,120);
      const sky=mat('#a92ac2');for(let i=0;i<22;i++){const m=mesh(this.course,new T.ConeGeometry(10+(i%4)*3,7+(i%3)*4,4),sky,(i-10)*10,-1,-98-(i%3)*5);m.rotation.y=i*.9;m.castShadow=false;}
      const sun=ball(this.course,new T.MeshBasicMaterial({color:'#ffb9c5'}),-27,28,-105,8,8,8);sun.castShadow=false;
      this.finish=new T.Group();this.course.add(this.finish);for(let x=0;x<12;x++)for(let z=0;z<2;z++)block(this.finish,(x+z)%2?M.black:M.white,(x-5.5)*.66,.035,-z*.65,.66,.06,.65);
      for(const s of[-1,1]){bone(this.finish,[s*3.8,0,0],[s*3.8,4.9,0],.08,M.pink);}const sign=label('臀力俱乐部','#43ffe4','#702ba2');sign.position.set(0,4.5,0);sign.scale.set(2,1.5,1);this.finish.add(sign);
      this.club=new T.Group();this.course.add(this.club);block(this.club,M.purple,0,2,-6,12,5,1.7);block(this.club,mat('#ffca39'),0,1.7,-4.99,2.2,3.4,.2);for(const s of[-1,1]){block(this.club,M.neon,s*4,2,-5.1,1.3,3,.08);block(this.club,M.purple,s*4,2,-5,1.1,2.8,.08);}const dance=label('DANCE','#37fff0','#702ba2');dance.position.set(0,5,-5);dance.scale.set(2,1.6,1);this.club.add(dance);
      this.homeItems=[];for(const [x,z,t]of[[-1,7,'weight'],[1,12,'milk'],[0,20,'weight'],[-1,27,'spike'],[1,35,'weight']]){const g=this.itemMesh({type:t});g.position.set(x*2.3,0,-z);this.course.add(g);this.homeItems.push(g);}
    }
    itemMesh(item){const g=new T.Group();
      if(item.type==='blackhole'){
        const core=mesh(g,new T.CircleGeometry(.74,40),new T.MeshBasicMaterial({color:'#03000a',side:T.DoubleSide}),0,.055,0);core.rotation.x=-Math.PI/2;core.castShadow=false;
        for(let i=0;i<3;i++){const ring=mesh(g,new T.TorusGeometry(.83+i*.14,.035,8,48),new T.MeshBasicMaterial({color:i===1?'#fb37d2':'#893fff'}),0,.075+i*.015,0);ring.rotation.x=Math.PI/2;ring.castShadow=false;}
        for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const spark=ball(g,M.neon,Math.cos(a)*1.13,.15,Math.sin(a)*1.13,.06,.06,.06);spark.castShadow=false;}
        const warning=label('黑洞 · 即死','#ffdcff','#34194f');warning.position.set(0,1.4,0);warning.scale.set(.72,.72,.72);g.add(warning);
      }
      if(item.type==='weight'){bone(g,[-.5,.32,0],[.5,.32,0],.075,M.green);for(const s of[-1,1]){const o=mesh(g,cylinder,M.green,s*.43,.32,0,.22,.2,.22);o.rotation.z=Math.PI/2;}}
      if(item.type==='milk'){block(g,M.green,0,.44,0,.52,.68,.43);block(g,M.white,0,.46,-.225,.32,.3,.015);mesh(g,cylinder,M.black,0,.86,0,.18,.16,.18);}
      if(item.type==='spike'){ball(g,M.red,0,.48,0,.37,.37,.37);for(let i=0;i<12;i++){const a=i*Math.PI*2/12,v=new T.Vector3(Math.cos(a),i%2?.7:-.3,Math.sin(a)).normalize();const o=mesh(g,new T.ConeGeometry(.1,.3,5),M.red,v.x*.43,.48+v.y*.43,v.z*.43);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v);}}
      if(item.type==='gate'){for(const s of[-1,1])block(g,mat('#ffcd3c'),s*.66,.95,0,.37,1.9,.36);block(g,mat('#ffcd3c'),0,2,0,1.7,.45,.4);}
      if(item.type==='wall'){for(let y=0;y<5;y++)for(let x=0;x<10;x++)block(g,M.brick,(x-4.5)*.8+(y%2)*.13,.22+y*.44,0,.77,.415,.37);const number=label('臀力 '+item.need);number.position.set(0,2.9,.21);g.add(number);}
      return g;
    }
    setCourse(run){this.pools=this.pools||{};for(const o of this.items){o.mesh.visible=false;(this.pools[o.item.type]??=[]).push(o.mesh);}this.items=[];this.itemMap=new Map();this.syncItems(run);this.homeItems.forEach(o=>o.visible=false);this.clearEffects();}
    syncItems(run){
      this.itemMap=this.itemMap||new Map();this.pools=this.pools||{};const current=new Set(run.items.map(i=>i.id));
      for(const [id,o]of this.itemMap){if(!current.has(id)){o.mesh.visible=false;(this.pools[o.item.type]??=[]).push(o.mesh);this.itemMap.delete(id);}}
      for(const item of run.items){if(this.itemMap.has(item.id))continue;const pool=this.pools[item.type]??=[],o=pool.pop()||this.itemMesh(item);o.position.x=item.x*2.3;this.course.add(o);this.itemMap.set(item.id,{item,mesh:o});}
      this.items=[...this.itemMap.values()];
    }
    clearEffects(){for(const e of this.effects)e.mesh.removeFromParent();this.effects=[];}
    buildArena(){
      const stage=mesh(this.arena,new T.CylinderGeometry(5.9,6.3,.65,8),M.purple,0,-.35,0);stage.receiveShadow=true;
      mesh(this.arena,new T.CylinderGeometry(5.7,5.7,.05,8),M.floor,0,0,0);
      for(const x of[-1.7,1.7]){const circle=mesh(this.arena,new T.CylinderGeometry(1.5,1.5,.03,48),M.blue,x,.045,0);circle.castShadow=false;}
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=(i+1)/8*Math.PI*2,p=[Math.cos(a)*5.45,0,Math.sin(a)*5.45],q=[Math.cos(b)*5.45,0,Math.sin(b)*5.45];if(p[2]>.1||q[2]>.1)continue;block(this.arena,M.post,p[0],1.15,p[2],.26,2.5,.26);for(const y of[.25,2.25])bone(this.arena,[p[0],y,p[2]],[q[0],y,q[2]],.045,M.fence);const diff=new T.Vector3(q[0]-p[0],0,q[2]-p[2]),len=diff.length();for(let j=0;j<Math.ceil(len/.26);j++){const t=j/Math.ceil(len/.26),px=p[0]+diff.x*t,pz=p[2]+diff.z*t;for(const dir of[-1,1]){const start=new T.Vector3(px,.3,pz),end=start.clone().add(new T.Vector3(diff.x/len*dir*1.2,1.9,diff.z/len*dir*1.2));bone(this.arena,start.toArray(),end.toArray(),.012,M.fence);}}}
      this.spots=[];for(let i=0;i<5;i++){const x=(i-2)*2.8;block(this.arena,M.black,x,7,-4,.5,.2,.5);const spot=new T.SpotLight(i%2?'#ff86e9':'#78ffff',65,24,.37,.7,1.5);spot.position.set(x,6.8,-3);spot.target.position.set(x*.5,0,0);this.arena.add(spot,spot.target);this.spots.push(spot);}
      for(let i=0;i<19;i++){const g=new T.Group(),material=mat(i%2?'#343f8b':'#424b8c');block(g,material,0,.75,0,.5,1.4,.4);ball(g,material,0,1.65,0,.27,.3,.25);g.position.set((i-9)*.95,0,-7.7-Math.abs(i-9)*.15);g.scale.setScalar(.7+(i%3)*.16);this.arena.add(g);}
      const sign=label('臀 力 对 决','#54ffe6','#263975');sign.position.set(0,5.3,-7);sign.scale.set(2.8,2.1,1);this.arena.add(sign);
    }
    effect(type,x=0){const material=type==='break'?M.brick:type==='hurt'?M.red:M.cream;for(let i=0;i<(type==='break'?22:12);i++){const size=type==='break'?.2:.07,o=mesh(this.scene,box,material,x,1,-.4,size,size,size);this.effects.push({mesh:o,v:new T.Vector3((Math.random()-.5)*6,2+Math.random()*5,(Math.random()-.5)*6),life:1.1});}}
    update(s){
      const {mode,run,time,duel,phase,phaseTime,dt}=s,battle=['battle','impact','counter'].includes(mode)||(mode==='result'&&duel)||(mode==='paused'&&s.pausedArena),isHome=!run,arena=!!battle;
      this.course.visible=!arena;this.arena.visible=arena;this.frog.root.visible=true;
      this.scene.fog.color.set(arena?'#4263c1':'#6ad8dc');this.scene.background.set(arena?'#3868bd':'#d340c5');
      if(!arena){
        this.frog.root.position.set(run?run.x*2.3:0,0,0);this.frog.root.rotation.set(0,isHome?Math.PI*.13:-(run.targetX-run.x)*.18,0);this.frog.body.rotation.z=0;this.frog.pose(run?run.strength:76,time,mode==='running');
        this.camera.position.set(isHome?2.2:run.x*.25,5.9,isHome?10.4:10);this.camera.lookAt(0,1.65,-4.5);this.sun.position.set(-6,12,7);this.sun.target.position.set(0,0,-6);
        const distance=run?run.distance*.24:time*.55;this.tiles.forEach((o,i)=>o.position.z=-i*2+10+distance%2);this.finish.visible=false;this.club.visible=false;
        for(const o of this.items){const z=-(o.item.z-(run?.distance||0))*.24;o.mesh.position.z=z;o.mesh.visible=!!run&&!o.item.done&&z<4&&z>-90;if(o.item.type==='weight')o.mesh.rotation.y=Math.sin(time*2+o.item.z)*.1;if(o.item.type==='blackhole'){o.mesh.rotation.y=time*.7;o.mesh.children[o.mesh.children.length-1].rotation.y=-time*.7;}}
        this.homeItems.forEach(o=>o.visible=isHome);
      }else{
        this.camera.position.set(-6.5,5.2,12.2);this.camera.lookAt(0,1.3,0);this.sun.position.set(-5,10,4);this.sun.target.position.set(0,0,0);
        this.frog.root.position.set(-1.12,0,0);this.frog.root.rotation.set(0,Math.PI/2,0);this.human.root.position.set(1.25,0,0);this.human.root.rotation.set(0,-Math.PI/2,0);const t=phaseTime;
        const frogStrength=(run?.strength||70)*(.55+.45*duel.playerHp/duel.playerMax);
        this.frog.pose(frogStrength,time,false,.9);this.human.pose(duel.enemyHp,time,.9,false);
        if(phase==='playerHit'){
          const charge=clamp(t/.35,0,1),slam=clamp((t-.35)/.16,0,1),rebound=clamp((t-.7)/.6,0,1);this.frog.root.position.x=-1.12-charge*.4+slam*1.12-rebound*.72;
          this.frog.body.rotation.z=-.15*charge+.2*slam;
          if(t>.47){const flight=clamp((t-.47)/1.35,0,1);if(duel.enemyHp<=0){this.human.root.position.set(1.25+flight*10,Math.sin(flight*Math.PI)*4+flight*2,-flight*2);this.human.root.rotation.z=-flight*6;this.human.root.rotation.x=flight*3;this.human.pose(0,time,0,true);}else{const bump=Math.sin(flight*Math.PI);this.human.root.position.x=1.25+bump*1.25;this.human.root.position.y=bump*.7;this.human.root.rotation.z=-bump*.55;this.human.pose(duel.enemyHp,time,.9-bump*.7,true);}}
        }else if(phase==='enemyHit'){
          const a=clamp(t/.35,0,1),b=clamp((t-.35)/.16,0,1),r=clamp((t-.7)/.6,0,1);this.human.root.position.x=1.25+a*.35-b*1.05+r*.7;
          if(t>.47){const k=clamp((t-.47)/1.35,0,1),bump=Math.sin(k*Math.PI);if(duel.playerHp<=0){this.frog.root.position.set(-1.12-k*10,bump*3.5+k,-k);this.frog.root.rotation.z=k*5;this.frog.root.rotation.x=k*3;}else{this.frog.root.position.x=-1.12-bump;this.frog.root.position.y=bump*.65;this.frog.root.rotation.z=bump*.32;}}
        }else{this.frog.body.rotation.z=0;}
      }
      for(const e of this.effects){if(mode!=='paused'){e.life-=dt;e.v.y-=9*dt;e.mesh.position.addScaledVector(e.v,dt);e.mesh.rotation.x+=dt*4;e.mesh.rotation.z+=dt*3;}if(e.life<=0)e.mesh.removeFromParent();}this.effects=this.effects.filter(e=>e.life>0);
      if(s.impactFlash>0){this.camera.position.x+=(Math.random()-.5)*s.impactFlash*.35;this.camera.position.y+=(Math.random()-.5)*s.impactFlash*.18;}
      if(run&&run.strength/170*6+250>this.camera.far){this.camera.far=run.strength/170*9+350;this.camera.updateProjectionMatrix();}this.frog.root.updateMatrixWorld(true);const inside=this.frog.cheeks.some(c=>c.worldToLocal(this.camera.position.clone()).lengthSq()<1);for(const c of this.frog.cheeks){c.material.depthTest=!inside;c.renderOrder=inside?1000:0;}this.renderer.render(this.scene,this.camera);
    }
  }
  window.Naiwa3D={World3D,makeFrog,makeHuman};
})();
