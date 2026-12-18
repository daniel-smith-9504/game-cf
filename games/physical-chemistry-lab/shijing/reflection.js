// Dongguan 2026 physics practical, question 7, page 3 of the second paper.
// The two extra angle samples and the hinged-screen observation are practice extensions.
window.makeReflection = function makeReflection(ctx) {
  const T = window.THREE;
  const model = new T.Group();
  ctx.root.add(model);
  const owned = new Set();
  const targets = [];
  function keep(item) { owned.add(item); return item; }
  function surface(color, roughness, metalness = 0) {
    return keep(new T.MeshStandardMaterial({color, roughness, metalness}));
  }
  function part(parent, geometry, material, x, y, z) {
    const object = new T.Mesh(keep(geometry), material);
    object.position.set(x, y, z);
    object.castShadow = !material.isMeshBasicMaterial;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(parent, w, h, d, material, x, y, z) {
    return part(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  }
  function cyl(parent, r, h, material, x, y, z) {
    return part(parent, new T.CylinderGeometry(r, r, h, 32), material, x, y, z);
  }
  function group(parent, x, y, z) {
    const object = new T.Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  const graphite = surface(0x23454a, .42, .45);
  const rubber = surface(0x242e32, .84);
  const metal = surface(0xadc4cb, .22, .74);
  const brass = surface(0xb98d53, .32, .6);
  const backing = surface(0xb7b6a0, .77);
  const mirror = surface(0xc1e1e5, .1, .67);
  const red = keep(new T.MeshBasicMaterial({color:0xff4031}));
  const hot = keep(new T.MeshBasicMaterial({color:0xffc29c}));
  const glass = surface(0x5eadd7, .13, .42);
  const half = 1.29, height = 1.42;
  const originY = .158;
  for (const x of [-1.10,1.10]) {
    for (const z of [-.23,.23]) cyl(model,.085,.048,rubber,x,.024,z);
  }
  box(model,2.72,.083,.72,graphite,0,.089,0);
  box(model,2.62,.018,.65,metal,0,.14,0);
  box(model,2.53,.009,.59,mirror,0,originY-.0045,0);
  // Carry the point label onto the near lip so the two optical traces stay clear.
  const ink = keep(new T.MeshBasicMaterial({color:0x31505a}));
  box(model,.008,.002,.292,ink,0,originY+.002,.148);
  const tag = document.createElement('canvas');
  tag.width=128; tag.height=96;
  const pen=tag.getContext('2d');
  pen.fillStyle='#26494d'; pen.fillRect(0,0,128,96);
  pen.fillStyle='#fff3cf'; pen.textAlign='center'; pen.font='bold 76px sans-serif';
  pen.fillText('O',64,77);
  const tagMap=keep(new T.CanvasTexture(tag)); tagMap.colorSpace=T.SRGBColorSpace;
  const tagMaterial=keep(new T.MeshBasicMaterial({map:tagMap}));
  part(model,new T.PlaneGeometry(.18,.135),tagMaterial,0,.089,.362);
  const board = group(model,0,originY,0);
  const left = group(board,0,0,0);
  const right = group(board,0,0,0);

  // Each screen carries its own printed graduations and rotates with its hinge.
  function printScreen(sign) {
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 704;
    const p = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const ox = sign < 0 ? w : 0, scale = w/half;
    p.fillStyle = '#f1efde'; p.fillRect(0,0,w,h);
    p.strokeStyle = '#a7b3ac'; p.lineWidth = 1.8;
    for (const radius of [.52,.91,1.06]) {
      p.beginPath(); p.arc(ox,h,radius*scale,Math.PI,2*Math.PI); p.stroke();
    }
    const location = (deg,r) => [ox+sign*scale*r*Math.sin(deg*Math.PI/180),h-scale*r*Math.cos(deg*Math.PI/180)];
    for(let a=0;a<=90;a++){
      const major = a%10===0, middle = a%5===0;
      const start = location(a,major?.91:middle?.97:1.015), end = location(a,1.06);
      p.strokeStyle = major?'#334c50':'#617677';p.lineWidth=major?2.8:1.7;
      p.beginPath();p.moveTo(...start);p.lineTo(...end);p.stroke();
      if (major && a>0 && a<90) {
        p.font='bold 18px sans-serif';p.textAlign='center';p.fillStyle='#304c50';
        const [x,y]=location(a,1.13);p.fillText(a+'°',x,y+6);
      }
    }
    // Matching shaded edge and highlight emphasize the two separate leaves.
    p.fillStyle = sign<0?'#b4b4a4':'#d2d3bd';
    p.fillRect(sign<0?w-5:0,0,5,h);
    p.strokeStyle='#3c6974'; p.lineWidth=5; p.setLineDash([10,7]);
    p.beginPath();p.moveTo(ox,h-2);p.lineTo(ox,30);p.stroke();p.setLineDash([]);
    p.fillStyle='#304c50';p.font='bold 18px sans-serif';p.textAlign='center';
    p.fillText(sign<0?'0°':'N',ox+sign*22,42);
    p.font='bold 22px sans-serif';p.textAlign=sign<0?'left':'right';
    p.fillText(sign<0?'入射侧  E':'反射侧  F',sign<0?20:w-20,38);
    p.font='16px sans-serif';
    p.fillText('90°',sign<0?18:w-18,h-9);
    const texture = keep(new T.CanvasTexture(canvas));
    texture.colorSpace = T.SRGBColorSpace;
    return keep(new T.MeshStandardMaterial({map:texture,roughness:.89}));
  }
  for(const [side,sign] of [[left,-1],[right,1]]) {
    box(side,half,height,.035,backing,sign*half/2,height/2,-.019);
    part(side,new T.PlaneGeometry(half,height),printScreen(sign),sign*half/2,height/2,.001);
  }
  // The red traces represent light scattered by the screen. A folded screen
  // leaves the specular reflection direction intact but no longer intercepts it.
  const illumination=group(board,0,0,.011);
  const incident=group(illumination,0,0,0), reflected=group(illumination,0,0,0);
  function trace(holder,length) {
    cyl(holder,.011,length,red,0,length/2,0);
    cyl(holder,.004,length,hot,0,length/2,.011);
  }
  trace(incident,1.15);
  trace(reflected,1.25);
  const spot=part(illumination,new T.SphereGeometry(.026,16,12),hot,0,.009,.008);
  const mount=group(board,0,0,.011);
  const emitter=group(mount,0,1.24,.012);
  cyl(emitter,.057,.19,graphite,0,.005,0);
  for(const y of [-.083,-.059,.067])cyl(emitter,.061,.015,metal,0,y,0);
  cyl(emitter,.033,.018,glass,0,-.097,0);
  box(emitter,.039,.043,.018,brass,0,.019,.056);
  const hinge = cyl(board,.018,height-.02,metal,0,height/2,-.041);
  hinge.receiveShadow=false;
  let stage, angle, reading, folded, lampOn, samples, dead=false;
  function visual() {
    board.rotation.x = stage===0 ? -.28 : 0;
    right.rotation.y = folded ? 1.07 : 0;
    const rad = angle*Math.PI/180;
    mount.rotation.z = rad;
    incident.rotation.z=rad;
    reflected.rotation.z=-rad;
    incident.visible=lampOn;
    reflected.visible=lampOn&&!folded;
    spot.visible=lampOn;
  }
  const btn=(id,label,primary=false)=>({id,label,primary});
  const slider=(id,label,value,min,max)=>({id,label,value,min,max,step:5,unit:'°'});
  const names=['竖直放置光屏','让光束射向镜面','读取并记录角度','观察折屏','恢复共面','归纳反射规律','整理器材','实验完成'];
  function panel() {
    visual();
    let instruction='', note='', controls=[], actions=[], focus=null;
    switch(stage) {
    case 0:
      instruction='平面镜已水平放置。将两块光屏展平，竖直立在镜面上，使中央的 ON 垂直于镜面。';
      actions=[btn('upright','竖直立好光屏',true)];focus=left;break;
    case 1:
      instruction='开启光源，让一束光紧贴左侧光屏，沿斜线射向镜面上的 O 点。';
      actions=[btn('light','开启光源',true)];focus=emitter;break;
    case 2:
      instruction='从法线 ON 起，看右侧光迹穿过哪条刻度，填入反射角。改变入射角，记录三组不同角度。';
      controls=[slider('angle','调节入射角',angle,15,75),slider('reading','我的反射角读数',reading,0,90)];
      actions=[btn('record','记录这组角度',true)];
      note=samples.length?'已记录（入射角 / 反射角） '+samples.map(s=>s+'° / '+s+'°').join('、'):'改变两次入射方向，分别记录三组入射角与反射角。';
      break;
    case 3:
      instruction='保持入射光不动，将右侧光屏沿 ON 向后折，观察右侧屏面上的光迹。';
      actions=[btn('fold','向后折转右屏',true)];note='拓展观察：检验反射光线所在的平面。';focus=right;break;
    case 4:
      instruction='折起的右屏上看不到反射光迹。把右屏转回原处，观察光迹是否重新出现。';
      actions=[btn('unfold','将右屏展平',true)];focus=right;break;
    case 5:
      instruction='右屏展平后，反射光迹再次出现。比较三组记录，选择符合观察结果的角度关系。';
      note=samples.map(s=>'入射 '+s+'°，反射 '+s+'°').join('　');
      actions=[btn('larger','反射角更大'),btn('equal','反射角等于入射角'),btn('smaller','反射角更小')];break;
    case 6:
      instruction='关闭光源，将光屏展平，复位光源和实验器材。';
      actions=[btn('tidy','关闭光源并整理',true)];focus=emitter;break;
    default:
      instruction='反射角等于入射角。反射光线、入射光线和法线在同一平面内，两条光线分别位于法线两侧。';
      note=samples.map(s=>s+'° / '+s+'°').join('　');
    }
    targets.length=0;
    if(focus){focus.userData.action=actions[0].id;focus.userData.label=actions[0].label;targets.push(focus);}
    ctx.ui({title:names[stage],step:Math.min(stage+1,7),total:7,instruction,note,actions,controls,
      metrics:[{label:'入射角',value:lampOn?angle+'°':'—'},{label:'右屏光迹',value:lampOn&&!folded?'可见':'无'},{label:'已记录',value:samples.length+' / 3'}]});
  }
  function act(id,value) {
    if(dead)return;
    if(stage===0&&id==='upright')stage=1;
    else if(stage===1&&id==='light'){lampOn=true;stage=2;}
    else if(stage===2&&(id==='angle'||id==='reading')){
      if(!Number.isFinite(Number(value)))return;
      const v=Math.round(Number(value)/5)*5;
      if(id==='angle')angle=Math.min(75,Math.max(15,v));else reading=Math.min(90,Math.max(0,v));
    }else if(stage===2&&id==='record'){
      if(samples.includes(angle)){ctx.toast('这个入射角已经记录过，请改变光源的方向。');return;}
      if(reading!==angle){ctx.toast('再看右侧光迹与 ON 之间的夹角，从竖直的 0° 起读。');return;}
      samples.push(angle);
      if(samples.length===3)stage=3;
    }else if(stage===3&&id==='fold'){folded=true;stage=4;}
    else if(stage===4&&id==='unfold'){folded=false;stage=5;}
    else if(stage===5&&id==='equal')stage=6;
    else if(stage===5&&(id==='larger'||id==='smaller')){ctx.toast('逐组比较两个角的读数，再选择它们的关系。');return;}
    else if(stage===6&&id==='tidy'){
      lampOn=false;angle=30;stage=7;panel();
      ctx.complete('完成三组角度测量和折屏观察。三组记录均满足反射角等于入射角。');return;
    } else return;
    panel();
  }
  function reset(){stage=0;angle=30;reading=0;folded=false;lampOn=false;samples=[];panel();}
  function dispose(){dead=true;targets.length=0;ctx.root.remove(model);owned.forEach(r=>r.dispose());}
  reset();
  return {act,reset,dispose,targets,update(){}};
};
