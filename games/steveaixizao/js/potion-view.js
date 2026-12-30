
class PotionView{
 constructor(THREE,scene,textures){
  this.materials={};
  for(const kind of ZOMBIE_POTIONS){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
   const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
   ctx.drawImage(textures.potion_overlay.image,0,0,16,16);ctx.globalCompositeOperation='source-in';ctx.fillStyle=kind==='fire_resistance'?'#f49b39':'#7be659';ctx.fillRect(0,0,16,16);
   ctx.globalCompositeOperation='source-over';ctx.drawImage(textures.potion.image,0,0,16,16);
   const map=new THREE.CanvasTexture(canvas);map.magFilter=THREE.NearestFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.colorSpace=THREE.SRGBColorSpace;
   this.materials[kind]=new THREE.SpriteMaterial({map,transparent:true,alphaTest:.1,depthWrite:false});
  }
  const sprite=()=>{const s=new THREE.Sprite(this.materials.fire_resistance);s.visible=false;scene.add(s);return s;};
  this.items=Array.from({length:MAX_ZOMBIE_POTIONS},sprite);
  this.markers=Array.from({length:MAX_ZOMBIES},()=>ZOMBIE_POTIONS.map(sprite));
 }
 update(world,time=0,alpha=1){
  const system=world.zombies;
  this.items.forEach((s,i)=>{const p=system.potions[i];s.visible=!!p?.active;if(!s.visible)return;s.material=this.materials[p.kind];s.position.set(p.x,p.y+Math.sin(time*2+i)*.035,.95);s.scale.set(.7,.7,1);});
  this.markers.forEach((markers,i)=>{
   const z=system.actors[i],enabled=z?.alive?ZOMBIE_POTIONS.filter(k=>z.buffs[k]):[];
   markers.forEach((s,n)=>{s.visible=n<enabled.length;if(!s.visible)return;s.material=this.materials[enabled[n]];
    const x=z.previousX+(z.x-z.previousX)*alpha,y=z.previousY+(z.y-z.previousY)*alpha;
    s.position.set(x+(n-(enabled.length-1)/2)*.32,y+zombieHeight(z.kind)+.25,1.4);s.scale.set(.3,.3,1);
   });
  });
 }
}
