
const FROST_TEXTURES=['frost_ice','frost_snow','frost_carved_pumpkin','frost_pumpkin_side','frost_pumpkin_top'];
function iceMaterial(THREE,textures,poison=false){return new THREE.MeshLambertMaterial({map:textures.frost_ice,color:poison?'#e386ff':'#c5edff',transparent:true,opacity:.88});}
class SnowGolemView{
 constructor(THREE,scene,textures){
  this.groups=[];this.world=null;this.pose=new THREE.Object3D;const box=new THREE.BoxGeometry(1,1,1),snow=new THREE.MeshLambertMaterial({map:textures.frost_snow}),stick=new THREE.MeshLambertMaterial({map:textures.planks_oak,color:'#947354'}),side=new THREE.MeshLambertMaterial({map:textures.frost_pumpkin_side}),top=new THREE.MeshLambertMaterial({map:textures.frost_pumpkin_top}),face=new THREE.MeshLambertMaterial({map:textures.frost_carved_pumpkin});
  for(let i=0;i<MAX_SNOW_GOLEMS;i++){
   const root=new THREE.Group;root.visible=false;scene.add(root);const body=new THREE.InstancedMesh(box,snow,2);
   [[.78,.8,.7,0,.4],[.58,.56,.56,0,1.06]].forEach(([w,h,d,x,y],n)=>{this.pose.position.set(x,y,0);this.pose.scale.set(w,h,d);this.pose.rotation.set(0,0,0);this.pose.updateMatrix();body.setMatrixAt(n,this.pose.matrix);});body.computeBoundingSphere();root.add(body);
   const head=new THREE.Mesh(box,[side,side,top,top,face,side]);head.scale.set(.62,.62,.62);head.position.set(0,1.65,.01);root.add(head);const arms=new THREE.InstancedMesh(box,stick,2);arms.frustumCulled=false;root.add(arms);this.groups.push({root,head,arms});
  }
 }
 update(world,dt=0,alpha=1){this.world=world;this.groups.forEach((v,i)=>{const g=world.frost.golems[i];v.root.visible=!!g;if(!g)return;const x=(g.previousX??g.x)*(1-alpha)+g.x*alpha,y=(g.previousY??g.y)*(1-alpha)+g.y*alpha;v.root.position.set(x,y,.86);v.root.rotation.z=Math.sin(g.walk*7)*.015;v.head.rotation.y=(g.direction||g.facing||1)*.22;for(let n=0;n<2;n++){const side=n?1:-1;this.pose.position.set(side*.59,1.12,.02);this.pose.rotation.set(0,0,side*(.18+Math.sin(g.walk*7)*.07));this.pose.scale.set(.78,.09,.1);this.pose.updateMatrix();v.arms.setMatrixAt(n,this.pose.matrix);}v.arms.instanceMatrix.needsUpdate=true;});}
}
