// The window's broad penumbra, baked in tabletop coordinates for both renderers.
window.labDaylight = function(scene) {
  const c=document.createElement('canvas');c.width=896;c.height=420;
  const p=c.getContext('2d'),img=p.createImageData(c.width,c.height);
  const soft=(a,b,x)=>{const n=Math.min(1,Math.max(0,(x-a)/(b-a)));return n*n*(3-2*n);};
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
    const x=(i/c.width-.5)*7.8,z=(j/c.height-.5)*3.55+.12,u=x*.93-z*.70;
    const band=soft(-2.7,-2.46,u)*(1-soft(1.9,2.17,u)),sill=1-soft(1.14,1.65,z+x*.13);
    const mullion=Math.abs(((u+9.4)/1.26-Math.floor((u+9.4)/1.26))-.48)*1.26;
    const cross=soft(.025,.115,mullion);const shade=.50+.50*cross;
    const idx=4*(j*c.width+i);img.data[idx]=255;img.data[idx+1]=222;img.data[idx+2]=160;img.data[idx+3]=band*sill*shade*37;
  }
  p.putImageData(img,0,0);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
  const o=new THREE.Mesh(new THREE.PlaneGeometry(7.8,3.55),m);o.rotation.x=-Math.PI/2;o.position.set(0,.001,.12);o.renderOrder=-3;
  const room=scene.getObjectByName('实验室与环境光');(room||scene).add(o);
};
