
// The skin uses Minecraft's 64x64 wide-player UV layout.
class SteveView{
 constructor(THREE,scene,textures){
  this.root=new THREE.Group;
  this.root.name='Steve';
  scene.add(this.root);
  this.material=new THREE.MeshLambertMaterial({map:textures.steve});
  this.THREE=THREE;this.scene=scene;this.textures=textures;this.effects=null;
  const unit=3/32;
  const joint=(name,x,y,z)=>{
   const group=new THREE.Group;
   group.name=name;
   group.position.set(x*unit,y*unit,z*unit);
   this.root.add(group);
   return group;
  };
  const part=(parent,width,height,depth,u,v,y)=>{
   const geometry=new THREE.BoxGeometry(width*unit,height*unit,depth*unit);
   const faces=[
    [u,v+depth,depth,height],[u+depth+width,v+depth,depth,height],
    [u+depth,v,width,depth],[u+depth+width,v,width,depth],
    [u+depth,v+depth,width,height],[u+2*depth+width,v+depth,width,height]
   ];
   const uv=geometry.attributes.uv;
   faces.forEach(([left,top,w,h],face)=>{
    const points=[[left,top],[left+w,top],[left,top+h],[left+w,top+h]];
    points.forEach(([x,y],corner)=>uv.setXY(face*4+corner,x/64,1-y/64));
   });
   const mesh=new THREE.Mesh(geometry,this.material);
   mesh.position.y=y*unit;
   parent.add(mesh);
   return mesh;
  };
  this.torso=joint('shirt',0,11,0);
  part(this.torso,8,12,4,16,16,0);
  this.head=joint('head',0,17,0);
  part(this.head,8,8,8,0,0,4);
  this.arms=[joint('right-arm',-6,17,0),joint('left-arm',6,17,0)];
  part(this.arms[0],4,12,4,40,16,-6);
  part(this.arms[1],4,12,4,32,48,-6);
  this.legs=[joint('right-leg',-2,5,0),joint('left-leg',2,5,0)];
  part(this.legs[0],4,12,4,0,16,-6);
  part(this.legs[1],4,12,4,16,48,-6);
  this.clock=0;
  this.world=null;
 }
 reset(world){
  this.world=world;
  this.clock=0;
  this.wet=0;
  this.happy=0;
  this.material.color.setHex(0xffffff);this.root.rotation.z=0;if(this.effects)this.effects.visible=false;
  this.sample=bathPoseTarget(world);
  this.root.position.set(this.sample.x,this.height(world,this.sample.y),.8);
  this.update(world,0);
 }
 height(world,y){
  const bath=world.goal||{y:2,height:4};
  return Math.min(y,bath.y+bath.height-2.8);
 }
 update(world,dt){
  if(world!==this.world){this.reset(world);return;}
  dt=Math.max(0,Math.min(.05,dt));
  this.clock+=dt;
  const target=bathPoseTarget(world);
  this.sample=target;
  const blend=1-Math.exp(-dt*4);
  this.wet+=(target.wet-this.wet)*blend;
  this.happy+=((target.state==='happy'?1:0)-this.happy)*blend;
  const time=this.clock;
  const worried=target.state==='worried';
  const health=world.steveHealth,hurt=!!health?.contact,dead=!!health?.dead,flashing=!!health?.hurtFlash&&Math.floor(health.hurtFlash*24)%2===0;
  this.material.color.setHex(dead?0xc52b32:flashing?0xffffff:hurt?(health.contact==='poison'?0x86d85c:0xff8973):0xffffff);
  this.root.rotation.z=dead?-Math.PI/2:0;
  const bob=Math.sin(time*2)*.035*target.floating;
  if(world.zombies?.steve){
   this.root.position.x=world.zombies.steve.x;
   this.root.position.y=world.zombies.steve.y;
  }else{
   this.root.position.x+=(target.x-this.root.position.x)*blend;
   this.root.position.y+=(this.height(world,target.y+bob)-this.root.position.y)*blend;
  }
  if(dead){
   // Centre the horizontal body over its standing position, keeping its feet-level floor.
   const pose=world.zombies?.steve||{x:target.x,y:this.height(world,target.y)};
   this.root.position.set(pose.x-27/32,pose.y+3/32,.8);
   this.head.rotation.set(0,0,0);this.torso.scale.set(1,1,1);
   for(const limb of [...this.arms,...this.legs])limb.rotation.set(0,0,0);
   this.action='dead';this.updateHealth(health,time);return;
  }
  this.head.rotation.y=Math.sin(time*.8)*.18;
  this.head.rotation.z=worried?Math.sin(time*12)*.08:Math.sin(time*1.6)*.035;
  this.torso.scale.x=1+Math.sin(time*1.7)*.012;
  this.action=worried?'shivering':this.happy>.5?'cheering':this.wet>.2?'scrubbing':'looking';
  this.arms.forEach((arm,index)=>{
   const sign=index===0?-1:1;
   const wave=index===1&&time%9>2&&time%9<4;
   const idle=wave?1.8+Math.sin(time*8)*.25:.08;
   const wash=.5+Math.sin(time*5+index*Math.PI)*.3;
   arm.rotation.z=sign*(idle*(1-this.wet)*(1-this.happy)+wash*this.wet*(1-this.happy)+(2.3+Math.sin(time*7)*.18)*this.happy);
   arm.rotation.x=Math.sin(time*4+index*Math.PI)*.2*this.wet;
  });
  this.legs.forEach((leg,index)=>{
   leg.rotation.x=Math.sin(time*3+index*Math.PI)*.15*target.floating;
  });
  this.updateHealth(health,time);
 }
 updateHealth(health,time){
  const visible=!!health&&(!!health.contact||!!health.dead);
  if(visible&&!this.effects){
   const THREE=this.THREE;this.effects=new THREE.Group;this.scene.add(this.effects);
   if(this.textures.fire_0){this.flame=new THREE.Sprite(new THREE.SpriteMaterial({map:this.textures.fire_0,transparent:true,alphaTest:.1,depthWrite:false}));this.flame.position.set(0,.7,.5);this.flame.scale.set(1.15,2.2,1);this.effects.add(this.flame);}
  }
  if(!this.effects)return;this.effects.visible=visible;if(!visible)return;
  this.effects.position.copy(this.root.position);
  if(this.flame){this.flame.visible=health.contact==='lava'&&!health.dead;this.flame.scale.y=2.2+Math.sin(time*16)*.1;}
 }
 diagnostics(){
  return{character:'steve',state:this.sample.state,action:this.world.steveHealth?.dead?'dead':this.world.steveHealth?.contact||this.action,health:this.world.steveHealth?.hp??100,healthBar:false,flames:!!this.flame?.visible,hurtFlash:this.world.steveHealth?.hurtFlash??0,poseTime:+this.clock.toFixed(2),x:+this.root.position.x.toFixed(3),y:+this.root.position.y.toFixed(3)};
 }
}
