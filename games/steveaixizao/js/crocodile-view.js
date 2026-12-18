

// Presentation only: the mascot never moves terrain or consumes bath water.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
class CrocodileView{
 constructor(THREE,scene,textures){
  this.root=new THREE.Group;scene.add(this.root);this.world=null;this.clock=0;this.bathClock=0;this.wet=0;this.happy=0;this.floating=0;
  const block=new THREE.BoxGeometry(2,2,2),pose=new THREE.Object3D;
  // Cuboid parts and original Minecraft wool keep the mascot consistent with the voxel world.
  const material=new THREE.MeshLambertMaterial({map:textures.wool_colored_white,color:0xffffff});
  const palette={green:0x7da53b,lime:0x96bb46,belly:0xd5e293,white:0xfffddd,black:0x22263b,purple:0x8771b4,claw:0x53b2c5,mouth:0x542e38,tongue:0xc75a65};
  const joint=(parent,x,y,z)=>{const g=new THREE.Group;g.position.set(x,y,z);parent.add(g);return g;};
  const color=new THREE.Color;
  const pieces=(parent,list)=>{const mesh=new THREE.InstancedMesh(block,material,list.length);list.forEach(([name,w,h,d,x,y,z],i)=>{pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,color.setHex(palette[name]));});mesh.computeBoundingSphere();parent.add(mesh);return mesh;};
  this.body=joint(this.root,0,0,0);
  this.torso=joint(this.body,-.35,.55,0);
  pieces(this.torso,[['green',.78,.96,.52,0,.03,0],['green',.90,.50,.55,-.12,-.38,0],['belly',.56,.73,.10,.14,-.08,.56],['belly',.69,.36,.10,.14,-.43,.57],['lime',.42,.38,.40,.14,.67,.04],...Array.from({length:3},(_,i)=>['purple',.19,.13,.20,-.94,-.25+i*.48,-.12])]);
  this.head=joint(this.body,-.05,1.65,.02);
  const eyes=[-.24,.30];
  pieces(this.head,[['green',.72,.66,.53,-.17,.12,0],['green',.54,.50,.43,.03,1.00,.13],['lime',.94,.29,.54,.60,-.15,.10],['green',.29,.37,.46,-.55,-.12,.12],['lime',.22,.16,.28,1.21,-.02,.22],['green',.10,.065,.025,1.10,.03,.66],['green',.065,.05,.025,1.35,.015,.51],...eyes.flatMap(x=>[['white',.225,.36,.06,x,1.00,.60],['black',.085,.16,.025,x+.055,.95,.685],['white',.025,.045,.012,x+.025,1.025,.721]])]);
  this.mouth=joint(this.head,.58,-.40,.68);
  pieces(this.mouth,[['mouth',.73,.24,.045,0,0,0],['tongue',.43,.055,.025,.08,-.14,.06]]);
  this.jaw=joint(this.head,-.03,-.30,.02);
  pieces(this.jaw,[['green',.80,.16,.51,.66,-.30,.12],['belly',.61,.065,.29,.71,-.38,.42],['white',.065,.12,.045,1.19,-.17,.74],['white',.065,.12,.045,.40,-.13,.74]]);
  this.lid=joint(this.head,0,1.37,.76);pieces(this.lid,eyes.map(x=>['green',.235,.37,.025,x,-.37,0]));this.lid.scale.y=.02;
  this.tail=joint(this.body,-1.10,.04,-.08);
  pieces(this.tail,[['green',.54,.24,.28,-.35,-.04,0],['green',.35,.18,.23,-.91,.08,0],['purple',.12,.13,.14,-.35,.31,-.04],['purple',.12,.13,.13,-.75,.32,-.04],['purple',.10,.12,.12,-1.07,.38,-.04]]);
  this.tailTip=joint(this.tail,-1.23,.17,0);
  pieces(this.tailTip,[['green',.18,.32,.20,-.15,.23,0],['green',.25,.15,.18,-.08,.57,0],['lime',.12,.10,.16,.20,.62,.015],['purple',.10,.12,.12,-.40,.23,-.03],['purple',.10,.12,.12,-.39,.52,-.03]]);
  this.arms=[];this.elbows=[];for(let i=0;i<2;i++){const arm=joint(this.body,i?.48:-.83,1.05,i?.66:-.36);arm.scale.x=i?1:-1;pieces(arm,[['green',.17,.35,.20,0,-.31,0]]);const elbow=joint(arm,.08,-.60,0);pieces(elbow,[['green',.19,.27,.21,.07,-.08,.025],['lime',.26,.16,.22,.19,-.31,.07],...[-.14,0,.14].map(x=>['claw',.045,.10,.045,.19+x,-.44,.26])]);this.arms.push(arm);this.elbows.push(elbow);}
  this.feet=[];for(const x of[-.91,.43]){const foot=joint(this.body,x,-.42,.20);pieces(foot,[['green',.40,.31,.42,-.06,.13,-.02],['lime',.49,.22,.41,.06,-.02,.14],...[-.21,0,.21].map(dx=>['claw',.095,.075,.11,.08+dx,-.15,.49])]);this.feet.push(foot);}
  this.sample=null;this.action='looking';
 }
 reset(world){const t=bathPoseTarget(world);this.world=world;this.sample=t;this.clock=this.bathClock=0;this.wet=t.wet;this.happy=world.goalReached&&!world.failed?1:0;this.floating=t.floating;this.root.position.set(t.x,t.y,.83);this.update(world,0);}
 update(world,dt){
  if(this.world!==world){this.reset(world);return;}
  dt=clamp(dt,0,.05);this.clock+=dt;this.bathClock-=dt;if(this.bathClock<=0){this.sample=bathPoseTarget(world);this.bathClock=.1;}
  const t=this.sample,blend=1-Math.exp(-dt*4),approach=(a,b)=>a+(b-a)*blend;
  this.wet=approach(this.wet,t.wet);this.floating=approach(this.floating,t.floating);this.happy=approach(this.happy,t.state==='happy'?1:0);
  const s=this.clock,wash=Math.sin(s*3.8),breath=Math.sin(s*1.7),worried=t.state==='worried'?1:0;
  // A readable waiting sequence: look for water, beckon, yawn, then tap one foot.
  // Soft envelopes return each gesture to the same planted rest pose.
  const phase=s%14,idle=(1-this.wet)*(1-this.happy)*(1-worried),window=(a,b,c,d)=>smooth(a,b,phase)*(1-smooth(c,d,phase));
  const wave=window(1.7,2.2,3.8,4.4)*idle,yawn=window(5,5.7,6.6,7.3)*idle,tap=window(8.5,9,10.8,11.5)*idle;
  this.action=worried?'shivering':this.happy>.5?'cheering':this.wet>.2?(this.floating>.5?'swimming':'scrubbing'):wave>.1?'beckoning':yawn>.1?'yawning':tap>.1?'foot-tapping':'looking';
  this.root.position.x=approach(this.root.position.x,t.x);const bob=Math.sin(s*2)*.045*this.floating;
  this.root.position.y=approach(this.root.position.y,t.y+bob);
  this.torso.scale.y=(1+breath*.018)*(1-.12*this.floating);this.torso.rotation.z=breath*.018*(1-this.happy);this.head.position.y=1.57-.60*this.floating+breath*.025;this.head.rotation.z=breath*.065+wash*.065*this.wet+yawn*.12+Math.sin(s*6)*.045*this.happy-.12*worried;
  this.head.rotation.y=Math.sin(s*.9)*.16*idle+Math.sin(s*9)*.06*worried;
  const g=world.goal||{y:2,height:4};this.body.position.y=Math.min(0,g.y+g.height-.15-this.root.position.y-(3.15-.60*this.floating));
  this.tail.rotation.z=Math.sin(s*1.8)*(.10+.08*this.wet+.06*this.happy);this.tailTip.rotation.z=Math.sin(s*1.8-.55)*.21;
  this.jaw.rotation.z=-.025-(.14+.055*Math.sin(s*5))*this.happy-.045*worried-yawn*.21;this.mouth.scale.y=.46+.54*this.happy+.12*this.wet+yawn*.65;
  this.arms.forEach((arm,i)=>{const sign=i?1:-1,washing=.10-this.wet*(.65+.25*Math.sin(s*5+i*Math.PI)),cheer=2+.30*Math.sin(s*7+i);
   arm.rotation.z=sign*(washing*(1-this.happy)+cheer*this.happy);arm.position.x=i?.48-.35*yawn:-.83;
   if(i)arm.rotation.z=arm.rotation.z*(1-wave-yawn)+wave*(2.1+.30*Math.sin(s*9))+yawn*1.8;
   this.elbows[i].rotation.z=-sign*(.08+this.wet*(.70+.35*Math.sin(s*7+i*Math.PI)))*(1-this.happy)+sign*.20*Math.sin(s*8+i)*this.happy;
   if(i)this.elbows[i].rotation.z=this.elbows[i].rotation.z*(1-wave-yawn)+wave*.24*Math.sin(s*9)+yawn*(-.75);
  });
  this.feet.forEach((foot,i)=>{const beat=i?Math.max(0,Math.sin(s*11))*tap:0;foot.rotation.z=Math.sin(s*4+i*Math.PI)*.22*this.floating+.16*beat;foot.position.y=-.42+.10*beat+.08*this.floating*(1+Math.sin(s*4+i*Math.PI))/2;});
  // Eyelid folds down from its top edge; eyes stay attached to the moving head.
  const blinkPhase=s%4.6,blink=1-smooth(0,.10,Math.abs(blinkPhase-3.9));this.lid.scale.y=Math.max(.02,blink,yawn*.65);
 }
 diagnostics(){return{state:this.sample.state,action:this.action,poseTime:Number(this.clock.toFixed(2)),depth:Number(this.sample.depth.toFixed(3)),x:Number(this.root.position.x.toFixed(3)),y:Number(this.root.position.y.toFixed(3)),head:Number(this.head.rotation.z.toFixed(4)),look:Number(this.head.rotation.y.toFixed(4)),tail:Number(this.tail.rotation.z.toFixed(4)),arm:Number(this.arms[1].rotation.z.toFixed(4)),elbow:Number(this.elbows[1].rotation.z.toFixed(4)),footLift:Number((this.feet[1].position.y+.42).toFixed(3)),blink:Number(this.lid.scale.y.toFixed(3)),floating:Number(this.floating.toFixed(3))};}
}
