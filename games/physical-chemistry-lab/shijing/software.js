// Triangle rasterizer for browsers without a GPU context. It consumes the same geometry,
// transforms and material maps as the accelerated view, including pending image loads.
window.LabSoftwareRenderer=class LabSoftwareRenderer {
  constructor(){
    this.isSoftwareRenderer=true;this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.capabilities={maxTextureSize:2048,getMaxAnisotropy:()=>1};this.shadowMap={};this.textures=new WeakMap();this.matrix=new THREE.Matrix4();this.mv=new THREE.Matrix4();this.normal=new THREE.Matrix3();this.instance=new THREE.Matrix4();this.combined=new THREE.Matrix4();this.color=new THREE.Color();this.sky=new THREE.Color();this.paintCount=0;this.backKey='';this.width=1;this.height=1;
  }
  setPixelRatio(){}
  setSize(w,h){
    const ratio=Math.min(1,1120/w,900/h);
    this.width=this.domElement.width=Math.max(2,Math.round(w*ratio));this.height=this.domElement.height=Math.max(2,Math.round(h*ratio));this.img=this.ctx.createImageData(this.width,this.height);this.z=new Float32Array(this.width*this.height);this.backKey='';
  }
  tex(map){
    if(!map?.image)return null;
    const cached=this.textures.get(map);if(cached&&cached.version===map.version)return cached;
    const img=map.image;if(!img.width||!img.height)return null;
    const c=document.createElement('canvas');const scale=Math.min(1,1500/img.width,900/img.height);c.width=Math.max(1,img.width*scale);c.height=Math.max(1,img.height*scale);const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,c.width,c.height);const t={version:map.version,pix:ctx.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height,rx:map.repeat.x,ry:map.repeat.y,wrap:map.wrapS===THREE.RepeatWrapping,flip:map.flipY};this.textures.set(map,t);return t;
  }
  render(scene,cam){
    if(!this.img)return;
    scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const rooms=[],opaque=[],clear=[];
    scene.traverseVisible(o=>{if(!o.isMesh&&!o.isSprite)return;let a=o;while(a&&a.name!=='实验室与环境光')a=a.parent;if(a)rooms.push(o);else if(o.material.transparent||o.isSprite)clear.push(o);else opaque.push(o);});
    const key=cam.matrixWorld.elements.map(v=>Math.round(v*1500)).join(',')+cam.projectionMatrix.elements[0].toFixed(4)+rooms.map(o=>o.material.map?.id||0).join(',');
    const objectsKey=opaque.concat(clear).map(o=>{
      const m=o.material, pose=o.matrixWorld.elements.map(v=>Math.round(v*2000));
      return [o.id,m.version,m.map?.id,m.map?.version,m.color?.getHex(),o.geometry?.attributes.position?.version,o.instanceMatrix?.version,o.count,Math.round(m.opacity*255),...pose].join('.');
    }).join('/');

    const sceneKey=key+objectsKey;if(sceneKey===this.drawKey)return;this.drawKey=sceneKey;
    const pixels=this.img.data;this.vp=cam;this.proj=cam.projectionMatrix.elements;
    if(this.backKey!==key){this.backKey=key;this.z.fill(0);this.sky.copy(scene.background||new THREE.Color(0xbccbc5)).convertLinearToSRGB();for(let i=0;i<pixels.length;i+=4){pixels[i]=this.sky.r*255;pixels[i+1]=this.sky.g*255;pixels[i+2]=this.sky.b*255;pixels[i+3]=255;}
      rooms.sort((a,b)=>(b.material.side===THREE.BackSide)-(a.material.side===THREE.BackSide));for(const o of rooms)this.object(o);
      // Defocus only distant shelving and the exterior, keeping the experiment plane sharp.
      const bc=this.bokehCanvas||(this.bokehCanvas=document.createElement('canvas'));bc.width=this.width;bc.height=this.height;
      const pc=bc.getContext('2d',{willReadFrequently:true});pc.putImageData(this.img,0,0);pc.filter='blur(2.2px)';pc.drawImage(bc,0,0);pc.filter='none';const blurred=pc.getImageData(0,0,this.width,this.height).data;
      const focusDist=cam.position.length();for(let i=0;i<this.z.length;i++){const d=this.z[i]>0?1/this.z[i]:30,blend=Math.min(1,Math.max(0,(d-focusDist-1)/2.2));if(!blend)continue;for(let ch=0;ch<3;ch++){const j=i*4+ch;pixels[j]+=(blurred[j]-pixels[j])*blend;}}
      this.base=new Uint8ClampedArray(pixels);this.baseZ=new Float32Array(this.z);
    }else{pixels.set(this.base);this.z.set(this.baseZ);}
    // Ground-contact shadows anchor each vessel to the counter, including glass.
    const shadows=this.contact||[];for(const s of shadows)this.shadow(s);
    this.projectedShadows(opaque);
    for(const o of opaque)this.object(o);
    if(!this.refraction||this.refraction.length!==pixels.length){this.refraction=new Uint8ClampedArray(pixels.length);this.glassDepth=new Float32Array(this.z.length);this.glassStamp=new Uint32Array(this.z.length);this.glassSerial=0;}this.refraction.set(pixels);
    const front=cam.matrixWorldInverse.elements;const depth=o=>-(front[2]*o.matrixWorld.elements[12]+front[6]*o.matrixWorld.elements[13]+front[10]*o.matrixWorld.elements[14]+front[14]);
    clear.sort((a,b)=>a.renderOrder-b.renderOrder||depth(b)-depth(a));
    for(const o of clear){if(o.isSprite)this.sprite(o);else this.object(o);}
    this.ctx.putImageData(this.img,0,0);
  }
  projectedShadows(objects){
    const w=this.width,h=this.height,canvas=this.shadowCanvas||(this.shadowCanvas=document.createElement('canvas'));
    const ratio=.45,sw=Math.ceil(w*ratio),sh=Math.ceil(h*ratio);if(canvas.width!==sw||canvas.height!==sh){canvas.width=sw;canvas.height=sh;}
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,sw,sh);ctx.fillStyle='#18231c';
    const inv=this.vp.matrixWorldInverse.elements,P=this.proj;const units=new THREE.Matrix4();
    const key=this.backKey+objects.filter(o=>o.castShadow&&!o.isInstancedMesh).map(o=>{const a=o.matrixWorld.elements;return [a[12],a[13],a[14],a[1],a[4],a[5]].map(i=>Math.round(i*40)).join('.');}).join('/')+sw+sh;
    if(this.shadowKey!==key){
      this.shadowKey=key;
      for(const o of objects){if(!o.castShadow||o.isInstancedMesh||!o.geometry?.attributes.position)continue;
        const v=o.geometry.attributes.position.array,m=o.matrixWorld.elements,idx=o.geometry.index?.array,n=idx?.length||v.length/3;
        let vtx=new Float32Array(v.length/3*2);
        for(let k=0,j=0;k<v.length;k+=3,j+=2){const a=v[k],b=v[k+1],c=v[k+2],height=m[1]*a+m[5]*b+m[9]*c+m[13];
          const x=m[0]*a+m[4]*b+m[8]*c+m[12]+height*.63,z=m[2]*a+m[6]*b+m[10]*c+m[14]+height*.23;
          const d=-(inv[2]*x+inv[10]*z+inv[14]),xx=(inv[0]*x+inv[8]*z+inv[12]),yy=(inv[1]*x+inv[9]*z+inv[13]);
          vtx[j]=(xx*P[0]/d+1)*sw*.5;vtx[j+1]=(1-yy*P[5]/d)*sh*.5;}
        ctx.beginPath();for(let q=0;q<n;q+=3){const a=(idx?idx[q]:q)*2,b=(idx?idx[q+1]:q+1)*2,c=(idx?idx[q+2]:q+2)*2;
          if((vtx[b]-vtx[a])*(vtx[c+1]-vtx[a+1])-(vtx[b+1]-vtx[a+1])*(vtx[c]-vtx[a])<=.015)continue;
          ctx.moveTo(vtx[a],vtx[a+1]);ctx.lineTo(vtx[b],vtx[b+1]);ctx.lineTo(vtx[c],vtx[c+1]);ctx.closePath();}ctx.fill();}
      const blur=this.blurCanvas||(this.blurCanvas=document.createElement('canvas'));blur.width=sw;blur.height=sh;const bc=blur.getContext('2d',{willReadFrequently:true});bc.filter='blur(1.5px)';bc.drawImage(canvas,0,0);this.shadowPixels=bc.getImageData(0,0,sw,sh).data;
    }
    if(!this.shadowPixels)return;const pix=this.img.data,mask=this.shadowPixels;
    for(let y=0;y<h;y++){const row=(Math.min(sh-1,(y*ratio)|0)*sw)*4;for(let x=0;x<w;x++){const alpha=mask[row+((x*ratio)|0)*4+3];if(!alpha)continue;const i=(y*w+x)*4;pix[i]*=1-alpha*.00175;pix[i+1]*=1-alpha*.00166;pix[i+2]*=1-alpha*.00148;}}
  }
  projPoint(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.vp);return [(v.x+1)*this.width/2,(1-v.y)*this.height/2];}
  shadow([x,z,r,strength]){
    const [cx,cy]=this.projPoint(x,.004,z),[ax,ay]=this.projPoint(x+r,.004,z),[bx,by]=this.projPoint(x,.004,z+r);const ux=ax-cx,uy=ay-cy,vx=bx-cx,vy=by-cy,det=ux*vy-uy*vx;if(Math.abs(det)<.001)return;
    const ex=Math.hypot(ux,vx),ey=Math.hypot(uy,vy),w=this.width,p=this.img.data;
    for(let y=Math.max(0,Math.floor(cy-ey));y<=Math.min(this.height-1,cy+ey);y++)for(let x=Math.max(0,Math.floor(cx-ex));x<=Math.min(w-1,cx+ex);x++){const a=((x-cx)*vy-(y-cy)*vx)/det,b=(ux*(y-cy)-uy*(x-cx))/det,t=1-a*a-b*b;if(t<=0)continue;const i=(y*w+x)*4,k=1-strength*t*t;p[i]*=k;p[i+1]*=k;p[i+2]*=k;}
  }
  sprite(o){if(o.material.opacity<.01)return;const v=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),a=this.projPoint(v.x,v.y,v.z);const b=this.projPoint(v.x,v.y+o.scale.y,v.z);const r=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])*.52);const p=this.img.data;for(let y=Math.max(0,(a[1]-r)|0);y<Math.min(this.height,a[1]+r);y++)for(let x=Math.max(0,(a[0]-r)|0);x<Math.min(this.width,a[0]+r);x++){const t=1-((x-a[0])**2+(y-a[1])**2)/(r*r);if(t<=0)continue;let i=(y*this.width+x)*4,k=t*t*o.material.opacity*.38;for(let j=0;j<3;j++)p[i+j]+=(238-p[i+j])*k;}}
  object(o){
    if(!o.geometry?.attributes.position||o.material.opacity<.008)return;
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,this.instance);this.combined.multiplyMatrices(o.matrixWorld,this.instance);this.mesh(o,this.combined);}}
    else this.mesh(o,o.matrixWorld);
  }
  mesh(o,world){
    const geo=o.geometry,pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv,m=o.material;
    this.mv.multiplyMatrices(this.vp.matrixWorldInverse,world);const M=this.mv.elements,N=this.normal.getNormalMatrix(world).elements,W=world.elements,cam=this.vp.position;
    const t=this.tex(m.map), w=this.width,h=this.height,px=this.proj[0],py=this.proj[5];this.color.copy(m.color).convertLinearToSRGB();const r=this.color.r*255,g=this.color.g*255,b=this.color.b*255,metal=m.metalness||0,rough=m.roughness??.7,basic=!!m.isMeshBasicMaterial,em=m.emissiveIntensity&&m.emissive?(m.emissive.r+m.emissive.g+m.emissive.b)*.45*m.emissiveIntensity:0;
    const data=pos.array,n=normal?.array,tex=uv?.array,count=pos.count;
    let v=this.pool;if(!v||v.length<count*10)this.pool=v=new Float32Array(count*10);
    for(let i=0;i<count;i++){
      const j=i*3,k=i*10,x=data[j],y=data[j+1],z=data[j+2];const cx=M[0]*x+M[4]*y+M[8]*z+M[12],cy=M[1]*x+M[5]*y+M[9]*z+M[13],d=-(M[2]*x+M[6]*y+M[10]*z+M[14]);v[k]=cx;v[k+1]=cy;v[k+2]=d;
      let lum=1,shine=0,reflectX=0,reflectY=0,fresnel=0;
      if(!basic&&n){const a=n[j],b=n[j+1],c=n[j+2];let nx=N[0]*a+N[3]*b+N[6]*c,ny=N[1]*a+N[4]*b+N[7]*c,nz=N[2]*a+N[5]*b+N[8]*c;let l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;
        lum=.57+.20*Math.max(0,ny)+.37*Math.max(0,-.55*nx+.73*ny-.40*nz)+.20*Math.max(0,-.56*nx+.52*ny+.64*nz)+em;
        if(rough<.56||metal>.4){let ex=cam.x-(W[0]*x+W[4]*y+W[8]*z+W[12]),ey=cam.y-(W[1]*x+W[5]*y+W[9]*z+W[13]),ez=cam.z-(W[2]*x+W[6]*y+W[10]*z+W[14]);let norm=1/(Math.sqrt(ex*ex+ey*ey+ez*ez)||1);ex*=norm;ey*=norm;ez*=norm;const dot=nx*ex+ny*ey+nz*ez,ry=2*dot*ny-ey,rx=2*dot*nx-ex,rz=2*dot*nz-ez;
          reflectX=nx*this.vp.matrixWorld.elements[0]+ny*this.vp.matrixWorld.elements[1]+nz*this.vp.matrixWorld.elements[2];reflectY=nx*this.vp.matrixWorld.elements[4]+ny*this.vp.matrixWorld.elements[5]+nz*this.vp.matrixWorld.elements[6];fresnel=Math.pow(1-Math.min(1,Math.abs(dot)),2.5);
          const windowLight=(rx<-.26&&ry>.05&&ry<.72)||((rz<-.28)&&ry>-.06&&ry<.68);const ceiling=ry>.68?1:0;
          shine=(windowLight?.86:.08)+(ceiling?.58:0);shine*=((1-rough)*metal*.68+(m.transparent?(1-rough)*.58:.095));shine+=Math.pow(1-Math.min(1,Math.abs(dot)),3)*(m.transparent?.44:metal*.22);
          lum*=1-metal*.48;}
      }
      if(m.isMeshPhysicalMaterial&&m.transparent&&m.opacity<.35){v[k+3]=reflectX;v[k+4]=reflectY;v[k+5]=fresnel;v[k+6]=shine;}else{v[k+3]=lum;v[k+4]=shine;v[k+5]=tex?tex[i*2]:0;v[k+6]=tex?tex[i*2+1]:0;}
      if(d>.04){v[k+7]=(cx*px/d+1)*w*.5;v[k+8]=(1-cy*py/d)*h*.5;v[k+9]=1/d;}
    }
    this.paint={glass:!!(m.isMeshPhysicalMaterial&&m.transparent&&m.opacity<.35),r,g,b,t,opacity:m.opacity,depth:m.depthWrite,side:m.side,px,py};const idx=geo.index?.array,len=idx?idx.length:count;
    const raster=()=>{for(let q=0;q<len;q+=3){const a=(idx?idx[q]:q)*10,b=(idx?idx[q+1]:q+1)*10,c=(idx?idx[q+2]:q+2)*10;if(v[a+2]<.055||v[b+2]<.055||v[c+2]<.055){if(v[a+2]>.055||v[b+2]>.055||v[c+2]>.055)this.clip(v,a,b,c);continue;}this.tri(v,a,b,c);}};
    if(this.paint.glass){
      this.glassSerial++;
      this.paint.collect=true;raster();this.paint.collect=false;
    }
    raster();
  }
  clip(v,a,b,c){
    const points=[v.slice(a,a+10),v.slice(b,b+10),v.slice(c,c+10)],out=[];let prev=points[2];for(const cur of points){if((prev[2]>=.056)!==(cur[2]>=.056)){const t=(.056-prev[2])/(cur[2]-prev[2]);const p=prev.map((n,j)=>n+(cur[j]-n)*t);out.push(p);}if(cur[2]>=.056)out.push(cur);prev=cur;}
    if(out.length<3)return;const arr=new Float32Array(out.length*10);out.forEach((p,i)=>{p[7]=(p[0]*this.paint.px/p[2]+1)*this.width*.5;p[8]=(1-p[1]*this.paint.py/p[2])*this.height*.5;p[9]=1/p[2];arr.set(p,i*10);});this.tri(arr,0,10,20);if(out.length===4)this.tri(arr,0,20,30);
  }
  tri(v,a,b,c){
    const ax=v[a+7],ay=v[a+8],bx=v[b+7],by=v[b+8],cx=v[c+7],cy=v[c+8],ar=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax),m=this.paint;if(Math.abs(ar)<.006||(m.side===0&&ar>0)||(m.side===1&&ar<0))return;
    const w=this.width,h=this.height,l=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));if(r<l||bottom<top)return;
    const f=1/ar,sx=(by-cy)*f,sy=(cx-bx)*f,tx=(cy-ay)*f,ty=(ax-cx)*f;let s0=((by-cy)*(l+.5-cx)+(cx-bx)*(top+.5-cy))*f,t0=((cy-ay)*(l+.5-cx)+(ax-cx)*(top+.5-cy))*f;
    const p=this.img.data,z=this.z,az=v[a+9],bz=v[b+9],cz=v[c+9],tex=m.t;
    for(let y=top;y<=bottom;y++,s0+=sy,t0+=ty){let s=s0,t=t0;for(let x=l;x<=r;x++,s+=sx,t+=tx){const u=1-s-t;if(s<-.00002||t<-.00002||u<-.00002)continue;const inv=s*az+t*bz+u*cz,i=y*w+x;if(inv<z[i]-.00001)continue;
      if(m.glass&&this.refraction){
        if(m.collect){if(this.glassStamp[i]!==this.glassSerial||inv>this.glassDepth[i]){this.glassStamp[i]=this.glassSerial;this.glassDepth[i]=inv;}continue;}
        if(this.glassStamp[i]!==this.glassSerial||inv+1e-7<this.glassDepth[i])continue;
        this.glassStamp[i]=0;
        const nx=s*v[a+3]+t*v[b+3]+u*v[c+3],ny=s*v[a+4]+t*v[b+4]+u*v[c+4],f=s*v[a+5]+t*v[b+5]+u*v[c+5],shine=s*v[a+6]+t*v[b+6]+u*v[c+6];
        const ox=Math.max(0,Math.min(w-1,Math.round(x+nx*(.6+1.9*f)))),oy=Math.max(0,Math.min(h-1,Math.round(y-ny*(.5+1.6*f)))),back=this.refraction,k=(oy*w+ox)*4,j=i*4;
        const alpha=.20+.57*f,refl=Math.min(.86,(.06+.8*f)*Math.min(1,shine));
        for(let q=0;q<3;q++){const reflected=(q===0?209:q===1?235:240);p[j+q]+=(back[k+q]*(q===0?.94:.99)*(1-refl)+reflected*refl-p[j+q])*alpha;}
        continue;}
      const lum=s*v[a+3]+t*v[b+3]+u*v[c+3],shin=(s*v[a+4]+t*v[b+4]+u*v[c+4])*180;let red=m.r*lum,green=m.g*lum,blue=m.b*lum,alpha=m.opacity;
      if(tex){let tu=(s*az*v[a+5]+t*bz*v[b+5]+u*cz*v[c+5])/inv*tex.rx,tv=(s*az*v[a+6]+t*bz*v[b+6]+u*cz*v[c+6])/inv*tex.ry;if(tex.wrap){tu-=Math.floor(tu);tv-=Math.floor(tv);}else{tu=Math.max(0,Math.min(.999999,tu));tv=Math.max(0,Math.min(.999999,tv));}if(tex.flip)tv=1-tv;const ti=(Math.min(tex.h-1,(tv*tex.h)|0)*tex.w+Math.min(tex.w-1,(tu*tex.w)|0))*4;red*=tex.pix[ti]/255;green*=tex.pix[ti+1]/255;blue*=tex.pix[ti+2]/255;alpha*=tex.pix[ti+3]/255;}
      if(alpha<.006)continue;const j=i*4;red=Math.min(255,red+shin*.96);green=Math.min(255,green+shin);blue=Math.min(255,blue+shin*1.04);
      if(alpha>.995){p[j]=red;p[j+1]=green;p[j+2]=blue;}else{p[j]+=(red-p[j])*alpha;p[j+1]+=(green-p[j+1])*alpha;p[j+2]+=(blue-p[j+2])*alpha;}
      if(m.depth)z[i]=inv;
    }}
  }
};
