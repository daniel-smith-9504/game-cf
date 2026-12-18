

class ZombieView{
 constructor(THREE,scene,textures){
  this.models=Array.from({length:MAX_ZOMBIES},()=>{
   // An independent juvenile rig: large head, compact torso and short limbs.
   const root=new THREE.Group;root.name='BabyZombie';root.userData.creature='baby-zombie';scene.add(root);
   const material=new THREE.MeshLambertMaterial({map:textures.zombie,alphaTest:.1});
   const joint=(name,x,y)=>{const group=new THREE.Group;group.name=name;group.position.set(x,y,0);root.add(group);return group;};
   const part=(parent,dimensions,pixels,u,v,offset=0)=>{
    const geometry=new THREE.BoxGeometry(...dimensions),[width,height,depth]=pixels;
    const faces=[[u,v+depth,depth,height],[u+depth+width,v+depth,depth,height],[u+depth,v,width,depth],[u+depth+width,v,width,depth],[u+depth,v+depth,width,height],[u+2*depth+width,v+depth,width,height]];
    faces.forEach(([left,top,w,h],face)=>[[left,top],[left+w,top],[left,top+h],[left+w,top+h]].forEach(([x,y],corner)=>geometry.attributes.uv.setXY(face*4+corner,x/64,1-y/64)));
    const mesh=new THREE.Mesh(geometry,material);mesh.position.y=offset;parent.add(mesh);
   };
   const head=joint('baby-head',0,.73),torso=joint('baby-shirt',0,.38);
   part(head,[.42,.42,.42],[8,8,8],0,0);
   part(torso,[.28,.28,.16],[8,12,4],16,16);
   const arms=[joint('baby-right-arm',-.19,.51),joint('baby-left-arm',.19,.51)];
   const legs=[joint('baby-right-leg',-.075,.25),joint('baby-left-leg',.075,.25)];
   // The original zombie skin uses the same upper-half UV layout for both limbs.
   for(const arm of arms)part(arm,[.1,.27,.12],[4,12,4],40,16,-.135);
   for(const leg of legs)part(leg,[.125,.23,.14],[4,12,4],0,16,-.115);
   const model={root,head,torso,arms,legs,material};
   model.root.visible=false;
   return model;
  });
  this.adultModels=Array.from({length:MAX_ZOMBIES},()=>{
   const model=new SteveView(THREE,scene,{steve:textures.zombie});
   model.root.name='Zombie';model.root.userData.creature='zombie';model.root.scale.setScalar(.63);
   for(const limbs of [model.arms,model.legs])limbs[1].children[0].geometry.setAttribute('uv',limbs[0].children[0].geometry.attributes.uv.clone());
   model.material.alphaTest=.1;model.root.visible=false;return model;
  });
  for(const model of [...this.models,...this.adultModels]){
   const separation=(model.torso.children[0].geometry.parameters.depth+model.arms[0].children[0].geometry.parameters.depth)/2+.025;
   model.arms[0].position.z=separation;model.arms[1].position.z=-separation;
  }
  const flameMaterial=new THREE.SpriteMaterial({map:textures.fire_0,transparent:true,alphaTest:.1,depthWrite:false});
  this.flames=this.models.map(()=>{
   const flame=new THREE.Sprite(flameMaterial);
   flame.visible=false;
   scene.add(flame);
   return flame;
  });
 }
 update(world,time=0,alpha=1){
  this.models.forEach((baby,index)=>{
   const z=world.zombies.actors[index];
   const adult=this.adultModels[index],model=z?.kind==='adult'?adult:baby;
   baby.root.visible=adult.root.visible=false;
   const visible=!!z&&(z.alive||z.deadTime<.45);
   model.root.visible=visible;
   this.flames[index].visible=visible&&z.burning;
   if(!visible)return;
   const x=z.previousX+(z.x-z.previousX)*alpha,y=z.previousY+(z.y-z.previousY)*alpha;
   model.root.position.set(x,y+(z.kind==='adult'?.4134375:0),.83);
   model.root.rotation.z=z.alive?0:-z.facing*Math.min(Math.PI/2,z.deadTime*5);
   model.root.rotation.y=z.facing*.18;
   model.material.opacity=z.alive?1:Math.max(0,1-z.deadTime/.45);
   if(model.material.transparent!==!z.alive){model.material.transparent=!z.alive;model.material.depthWrite=z.alive;model.material.needsUpdate=true;}
   model.material.color.setHex(z.burning?0xff947b:0xffffff);
   model.head.rotation.y=z.facing*.15;
   model.arms.forEach(arm=>{arm.rotation.z=z.facing*1.15;arm.rotation.x=0;});
   const moving=Math.abs(z.x-z.previousX)>.001;
   model.legs.forEach((leg,i)=>{leg.rotation.x=0;leg.rotation.z=moving?Math.sin(z.walk*14+i*Math.PI)*(z.kind==='adult'?.4:.6):0;});
   const flame=this.flames[index];
   flame.position.set(x,y+(z.kind==='adult'?1:.5),1.05);
   flame.scale.set(z.kind==='adult'?.9:.75,(z.kind==='adult'?2:1.1)+Math.sin(time*16)*.08,1);
  });
 }
}
