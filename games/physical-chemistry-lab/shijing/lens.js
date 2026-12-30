'use strict';
(() => {
  const guideUrl='https://jyt.hunan.gov.cn/jyt/sjyt/jyzbc/zbczcwj/jszb/202506/t20250605_33692365.html#:~:text=以焦距f%3D10';
  const entry=(title,section,items,practice)=>({title,ref:'湖南省初中物理实验操作规范指南（2023版）「探究凸透镜成像的规律」'+section,items,practice});
  window.labManuals.lens={source:'湖南省教育厅《湖南省初中实验操作规范指南（2023版）》物理部分。网页选用指南允许的 F 形光源，按给出的焦距和七个物距模拟。光屏移动、容许的读数误差及观察窗为网页教学设计。',links:[['湖南省教育厅 · 物理实验操作规范指南（2023版）',guideUrl]],steps:[
    entry('沿主光轴调高','仪器准备',['水平放稳光具座，将发光物体、透镜和光屏沿导轨依次排好。','调节发光图案中心，使它与透镜中心、光屏中心等高。'], '移动光源升降杆，观察机位前方的三只支座，再点亮 F。'),
    entry('寻找清晰的实像','实验操作过程第 1–5 项',['分次把物体放在焦距以外。每次前后移动光屏，比较图案边缘，选出最清晰的位置。','从透镜光心量起，记录物距和像距，并比较像相对物体的方向与大小。'], '物距依次为 30、25、20、15、12 cm。光屏按 0.5 cm 移动。每次记录后，光源会移到下一个物距。'),
    entry('让物体位于焦点','实验操作过程第 6 项',['把物体放到焦点上，沿导轨来回移动光屏。','比较几个屏位的亮斑，记录能否得到边缘清楚的图案。'], '焦距为 10 cm。至少比较相距 8 cm 的两个屏位，再提交观察。'),
    entry('在焦距以内观察','实验操作过程第 7 项',['把物体移到透镜与焦点之间，先尝试用光屏承接。','移走光屏，从原光屏所在的一侧透过透镜看物体，比较像的方向和大小。'], '在两个不同的屏位观察后，移开光屏。观察窗随即切换为透镜中的视野。'),
    entry('比较各组记录','实验操作过程第 8 项',['对照物距、像距及像的性质，比较物体接近焦点时的变化。','区分光屏承接的实像与透过透镜观察到的虚像。'], '「实验记录」中可以回看七个物距对应的观察结果。'),
    entry('关闭光源并归位','整理仪器',['关闭发光物体，将滑座与光学元件归位，清理台面并保留数据。'], '关闭 F 形光源，复位光屏和升降杆。')
  ]};
  const realTrials=[30,25,20,15,12],focal=10;
  const names=window.labManuals.lens.steps.map(s=>s.title);
  function optics(u,v){
    if(u<=focal)return {clear:false,blur:9,scale:1};
    const best=focal*u/(u-focal),error=Math.abs(v-best);
    return {clear:error<=.26,blur:Math.min(8,error*1.35),scale:v/u};
  }
  // Draw the same asymmetric letter with a defined centre on the 3D surfaces and in the observation window.
  const glyph='M-5 -8H5V-5H-2V-1H4V2H-2V8H-5Z';
  window.lensReadout=function(data){
    const {u,v,pulled}=data,virtual=pulled&&u<focal;
    const {blur,scale}=optics(u,v),real=u>focal;
    const magnification=virtual?2:scale;
    const reference=Math.min(2.6,4.25/Math.max(1,magnification));
    const zoom=reference*magnification;
    const turn=real?180:0;
    const light=(virtual||real)?'<g transform="translate(176 46) rotate('+turn+') scale('+zoom+')"><path d="'+glyph+'" fill="'+(virtual?'#bb711b':'#efac52')+'" '+(real&&blur>.05?'filter="url(#lensBlur)"':'')+'/></g>':'<ellipse cx="176" cy="46" rx="32" ry="22" fill="#edac56" opacity=".32" filter="url(#lensGlow)"/>';
    return '<figure class="instrument-detail"><figcaption>'+(virtual?'透镜中的视野 · 从光屏侧观察':'光屏放大 · 磨砂屏背面观察')+'</figcaption><svg viewBox="0 0 260 106" role="img" aria-label="'+(virtual?'正立放大的虚像':real?(optics(u,v).clear?'光屏上 F 轮廓清晰':'光屏上投影偏虚'):'屏上只有漫散亮斑')+'"><defs><filter id="lensBlur" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="'+(blur/zoom).toFixed(2)+'"/></filter><filter id="lensGlow"><feGaussianBlur stdDeviation="7"/></filter></defs><rect x="1" y="1" width="258" height="104" rx="6" fill="'+(virtual?'#e4e7d9':'#434a46')+'"/>'+'<path d="M84 10V96" stroke="#96a496" opacity=".5"/><g transform="translate(42 46) scale('+reference+')"><path d="'+glyph+'" fill="'+(virtual?'#bb711b':'#efac52')+'"/></g>'+light+'<g text-anchor="middle" font-family="sans-serif" font-size="11" fill="'+(virtual?'#344b40':'#eeeadc')+'"><text x="42" y="96">光源原形</text><text x="176" y="96">'+(virtual?'透镜内所见':'光屏所见')+'</text></g></svg></figure>';
  };
  window.lensDiagram=function(step){
    const virtual=step===4;
    // Use u=f/2 so the backward ray extensions meet at twice the object height.
    const drawing=virtual?'<path d="M103 44H140L214 59M103 44L140 59L214 89"/><path d="M140 44L66 29M140 59L66 29" stroke-dasharray="3 3"/>':step===3?'<path d="M85 42H140L222 67.35M85 42L140 59L222 84.35"/>':'<path d="M48 38H140L232 80M48 38L140 59L232 80"/>';
    const ox=virtual?103:step===3?85:48,oy=virtual?44:step===3?42:38;
    return '<svg viewBox="0 0 280 128" role="img" aria-label="凸透镜装置与示例光路"><rect width="280" height="128" fill="#f1f3e9"/><g fill="none" stroke="#547165" stroke-width="1.6"><path d="M14 59H266" stroke-dasharray="4 3"/><path d="M140 18Q122 59 140 99Q158 59 140 18Z" fill="#c8e3df"/><path d="M'+ox+' 59V'+oy+'m-3 5 3-5 3 5" stroke="#b17738" stroke-width="3"/><g stroke="#b58034">'+drawing+'</g></g><g fill="#40574b" font-size="11" font-family="sans-serif"><text x="18" y="119">'+(virtual?'虚线为出射光线的反向延长线':step===3?'焦点上的一点发出的光，经透镜后成为平行光':'示例：物距等于两倍焦距时，成倒立等大的实像')+'</text></g></svg>';
  };
  window.makeLens=function(ctx){
    const T=window.THREE, root=new T.Group(), resources=new Set(),targets=[];
    ctx.root.add(root);
    function own(a){resources.add(a);return a;}
    function material(color,metalness=.15){return own(new T.MeshStandardMaterial({color,metalness,roughness:.48}));}
    function mesh(parent,geometry,mat,x,y,z){
      const obj=new T.Mesh(own(geometry),mat);obj.position.set(x,y,z);obj.castShadow=!mat.transparent;obj.receiveShadow=true;parent.add(obj);return obj;
    }
    function group(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
    function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
    function cylinder(p,r,h,m,x,y,z){return mesh(p,new T.CylinderGeometry(r,r,h,24),m,x,y,z);}
    const dark=material(0x223631),metal=material(0xa2afac,.65),brass=material(0xbe995f,.58),rubber=material(0x303633,.02);
    const center=.84,lensX=-.43,unit=.032;
    for(const x of [-1.38,1.46]){
      box(root,.20,.075,.56,dark,x,.0375,0);
      for(const z of [-.13,.13])box(root,.17,.075,.10,metal,x,.11,z);
    }
    for(const z of [-.13,.13]) box(root,3.20,.09,.09,metal,.04,.19,z);
    box(root,3.19,.115,.032,dark,.04,.165,.18);
    // A printed centimetre scale starts at the left end of the rail, lens fixed at the 35 cm mark.
    const scale=document.createElement('canvas');scale.width=2048;scale.height=112;
    const pen=scale.getContext('2d');pen.fillStyle='#e9e6d1';pen.fillRect(0,0,2048,112);pen.fillStyle='#213931';
    for(let cm=0;cm<=99;cm++){const x=(cm+.25)*2048/100;pen.fillRect(x,0,2,cm%5?23:37);if(cm%5===0){pen.font='32px sans-serif';pen.fillText(cm,x+4,76);}}
    function texture(canvas){const t=own(new T.CanvasTexture(canvas));t.colorSpace=T.SRGBColorSpace;return t;}
    const rulerMap=texture(scale);
    mesh(root,new T.PlaneGeometry(3.20,.101),own(new T.MeshStandardMaterial({map:rulerMap})),lensX+.472,.165,.198);
    function sled(x){
      const g=group(root,x,0,0);
      box(g,.138,.082,.41,dark,0,.276,0);box(g,.012,.066,.014,brass,0,.220,.202);
      cylinder(g,.033,.21,metal,0,.422,0);cylinder(g,.056,.11,dark,0,.355,0);
      const screw=cylinder(g,.033,.074,brass,0,.365,.079);screw.rotation.x=Math.PI/2;
      return g;
    }
    const source=sled(0),lens=sled(lensX),screen=sled(0);
    cylinder(lens,.024,.10,metal,0,.545,0);
    const glass=own(new T.MeshStandardMaterial({color:0xcee7dd,transparent:true,opacity:.30,depthWrite:false,roughness:.13,metalness:.1}));
    const optic=mesh(lens,new T.SphereGeometry(.245,40,20),glass,0,center,0);
    optic.scale.x=.14;
    const rim=mesh(lens,new T.TorusGeometry(.247,.013,10,64),dark,0,center,0);rim.rotation.y=Math.PI/2;
    for(const x of [-.012,.012]){const lip=mesh(lens,new T.TorusGeometry(.247,.005,8,60),brass,x,center,0);lip.rotation.y=Math.PI/2;}
    const sourceHead=group(source,0,center,0);
    const sourceRod=cylinder(source,.026,.16,metal,0,.60,0);
    box(sourceHead,.085,.30,.24,dark,-.043,0,0);
    const lampMat=own(new T.MeshBasicMaterial({color:0xffbd61}));
    const bright=group(sourceHead,.003,0,0);
    box(bright,.006,.122,.024,lampMat,0,0,.025);box(bright,.006,.022,.073,lampMat,0,.050,0);box(bright,.006,.021,.057,lampMat,0,.008,.007);
    const board=group(screen,0,center,0),sw=.67,sh=.69;
    for(const z of [-sw/2,sw/2])box(board,.032,sh+.035,.022,dark,0,0,z);
    for(const y of [-sh/2,sh/2])box(board,.032,.02,sw,dark,0,y,0);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ink=canvas.getContext('2d'),map=texture(canvas);
    const face=mesh(board,new T.PlaneGeometry(sw,sh),own(new T.MeshBasicMaterial({map,side:T.DoubleSide})),0,0,0);face.rotation.y=Math.PI/2;
    // When the screen is removed its entire sled sits on the workshop mat.
    const mat=group(root,1.24,0,.60);
    box(mat,.52,.018,.54,rubber,0,.009,0);
    for(const z of [-.13,.13])box(mat,.25,.060,.075,dark,0,.048,z);
    mat.visible=false;
    let stage,u,v,height,trial,records,pulled,finished,initialV,compared;
    function renderScreen(){
      ink.save();ink.clearRect(0,0,256,256);ink.fillStyle='#cacbc0';ink.fillRect(0,0,256,256);
      if(stage>0&&!finished&&!pulled){
        const optical=optics(u,v);ink.translate(128,128);
        if(u>focal){
          ink.rotate(Math.PI);ink.filter='blur('+Math.max(0,optical.blur*1.7)+'px)';
          ink.scale(2.75*optical.scale,2.75*optical.scale);ink.fillStyle='#d78331';
          ink.beginPath();ink.moveTo(-5,-8);ink.lineTo(5,-8);ink.lineTo(5,-5);ink.lineTo(-2,-5);ink.lineTo(-2,-1);ink.lineTo(4,-1);ink.lineTo(4,2);ink.lineTo(-2,2);ink.lineTo(-2,8);ink.lineTo(-5,8);ink.closePath();ink.fill();
        }else{
          const halo=ink.createRadialGradient(0,0,0,0,0,62);
          halo.addColorStop(0,'#eeb777');halo.addColorStop(1,'rgba(215,167,103,0)');ink.fillStyle=halo;ink.fillRect(-62,-62,124,124);
        }
      }
      ink.restore();map.needsUpdate=true;
    }
    function sync(){
      source.position.x=lensX-u*unit;
      sourceHead.position.y=center+height*.025;
      const stemTop=sourceHead.position.y-.15;
      sourceRod.position.y=(stemTop+.49)/2;sourceRod.scale.y=(stemTop-.49)/.16;
      lampMat.color.setHex(stage>0&&!finished?0xffbd61:0x8a968f);
      screen.position.set(pulled?1.24:lensX+v*unit,pulled?-.157:0,pulled?.60:0);
      // Rubber parking blocks support the broad shoe after lifting it off the rail.
      mat.visible=pulled;
      renderScreen();
    }
    const button=(id,label,primary=true)=>({id,label,primary});
    const range=(id,label,value,min,max,step,unit)=>({id,label,value,min,max,step,unit});
    function panel(){
      sync();let instruction='',note='',actions=[],controls=[],readout=null;
      const screenRange=range('screen','光屏到透镜的距离',v,5,62,.5,' cm');
      if(stage===0){
        instruction='已知焦距为 10 cm。升降 F 形光源，使其中心与透镜、光屏中心同高，再开启光源。';
        controls=[range('height','光源相对光轴高度',height,-4,4,1,' 格')];actions=[button('align','确认同高并点亮')];
      }else if(stage===1){
        instruction='物距 '+u+' cm。来回移动光屏，找到倒立 F 的边缘最清楚的位置，再保存读数。';
        controls=[screenRange];actions=[button('record','记录清晰像')];note='第 '+(trial+1)+' / 5 组实像测量 · 每小格 0.5 cm。';
      }else if(stage===2||stage===3&&!pulled){
        instruction='光源已移到'+(stage===2?'焦点上（10 cm）':'焦点以内（5 cm）')+'。改变屏位，查看能否在光屏上找到清楚的 F。';
        controls=[screenRange];actions=[button('noImage',stage===2?'记录：屏上无清晰像':'记录并移开光屏')];
        note=compared?'已比较不同屏位，可提交观察。':'在导轨上移动光屏至少 8 cm，比较两处的图案。';
      }else if(stage===3){
        instruction='从原光屏所在的一侧透过透镜观察。和光源上的 F 比较，透镜中的像有什么特点？';
        actions=[button('virtual','正立、放大'),button('inverted','倒立、缩小',false)];
      }else if(stage===4){
        instruction='回看五组实像记录。物体从二倍焦距以外逐渐靠近焦点时，清晰的像怎样变化？';
        actions=[button('trend','像距变大，像变大'),button('wrongTrend','像距变小，像变小',false)];
      }else if(!finished){
        instruction='已完成实像与虚像的观察。关闭光源，把屏架放回光具座，保留实验记录。';actions=[button('tidy','关闭光源并归位')];
      }else instruction='实验完成。打开实验记录可回看七个物距的观察结果。';
      if(stage>=1&&stage<=3)readout={kind:'lens-view',u,v,pulled};
      targets.length=0;
      if(stage===0||stage===1||stage===5&&!finished){const target=stage===1?face:sourceHead;target.userData.action=actions[0].id;target.userData.label=actions[0].label;targets.push(target);}
      ctx.ui({title:finished?'实验完成':names[stage],step:stage+1,total:6,instruction,note,controls,actions,readout,metrics:[{label:'透镜焦距',value:'10 cm'},{label:'物距 u',value:u+' cm'},{label:'光屏距离',value:pulled?'已移开':v+' cm'}],table:{headers:['物距 / cm','像距 / cm','像的性质'],rows:records.map(row=>row.slice())}});
    }
    function act(id,value){
      const num=Number(value);
      if(id==='height'&&stage===0&&Number.isFinite(num))height=Math.max(-4,Math.min(4,Math.round(num)));
      else if(id==='align'&&stage===0){
        if(height!==0){ctx.toast('发光图案的中心还偏离主光轴，请继续调整高度。');return;}
        stage=1;
      }else if(id==='screen'&&stage>=1&&stage<=3&&!pulled&&Number.isFinite(num)){
        v=Math.min(62,Math.max(5,Math.round(num*2)/2));
        if(Math.abs(v-initialV)>=8)compared=true;
      }else if(id==='record'&&stage===1){
        if(!optics(u,v).clear){ctx.toast('F 的边缘还不够清晰。尝试向另一侧微调光屏。');return;}
        records.push([u,v,'倒立、'+(u>20?'缩小':u===20?'等大':'放大')+'的实像']);
        trial++;
        if(trial<realTrials.length)u=realTrials[trial];
        else {stage=2;u=10;initialV=v;compared=false;}
      }else if(id==='noImage'&&(stage===2||stage===3&&!pulled)){
        if(!compared){ctx.toast('先换到相隔至少 8 cm 的另一处屏位，再比较。');return;}
        if(stage===2){records.push([10,'—','有限屏距内无清晰像']);stage=3;u=5;initialV=v;compared=false;}
        else pulled=true;
      }else if(stage===3&&pulled&&id==='virtual'){
        records.push([5,'—','正立、放大的虚像']);stage=4;
      }else if(stage===3&&pulled&&id==='inverted'){ctx.toast('注意透镜中 F 的朝向，再与原光源的字母作比较。');return;}
      else if(stage===4&&id==='trend')stage=5;
      else if(stage===4&&id==='wrongTrend'){ctx.toast('比较物距 30 cm 与 15 cm 的两行记录，再选一次。');return;}
      else if(stage===5&&id==='tidy'&&!finished){finished=true;pulled=false;height=0;u=30;v=20;panel();ctx.complete('已记录五组实像，并在焦点和焦点以内比较了光屏与透镜中的现象。');return;}
      else return;
      panel();
    }
    function reset(){stage=0;trial=0;u=30;v=23;height=-3;records=[];pulled=false;finished=false;initialV=v;compared=false;panel();}
    function dispose(){targets.length=0;ctx.root.remove(root);resources.forEach(item=>item.dispose());}
    reset();return {act,reset,dispose,targets,update(){}};
  };
})();
