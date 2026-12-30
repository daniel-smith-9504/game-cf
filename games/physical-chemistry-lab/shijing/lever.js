(() => {
  'use strict';
  const official='https://jyt.hunan.gov.cn/jyt/sjyt/jyzbc/zbczcwj/jszb/202506/t20250605_33692365.html';
  const guide='湖南省初中物理实验操作规范指南（2023 版）· 探究杠杆的平衡条件';
  const titles=['测力计调零','空载调平','悬挂钩码并记录','竖直向上拉','斜向上拉','比较力和力臂','卸载并整理'];
  const entries=[
    ['仪器准备',['检查支架、杠杆、钩码与弹簧测力计。沿竖直方向拿稳空载测力计，校正到零位。'],'看指针与零线的位置，旋动调零钮后确认。'],
    ['仪器准备／实验操作过程',['以杠杆中部为支点。空载时移动端部螺母，调整到横梁水平且静止。'],'本台右端起初偏轻。移动右侧平衡螺母直至横梁水平，再锁定。'],
    ['实验操作过程·改变悬点和载荷',['先在支点左右挂上钩码，改变悬点直到横梁水平。由支点量到各竖直力的作用线。','改变左侧位置，再改变钩码数目。每次记录两边的力和对应力臂。'],'每枚钩码 50 g，此处取 g≈10 N/kg，每格 2 cm。按三组给定条件平衡右侧钩码。'],
    ['实验操作过程·竖直拉力',['在支点同一侧悬挂钩码，并在另一悬点用测力计竖直向上拉。横梁恢复水平后，正对刻度读数，记录拉力与力臂。'],'右侧第 4 格挂一枚钩码，在右侧第 2 格施加拉力。调整拉力，观察刻度和横梁。'],
    ['实验操作过程·改变拉力方向',['保持钩码、拉力作用点不动，将测力计改为斜向上拉。重新调到水平，比较所需拉力。','从支点向拉力作用线作垂线，垂线段的长度就是力臂。'],'网页采用与竖直方向成 60° 的拉法。即使钩点相同，改变方向也会改变力臂。'],
    ['实验操作过程·比较各组数据',['比较水平平衡时各组动力与动力臂的乘积，以及阻力与阻力臂的乘积。'],'在实验记录中查看自己的五行数据，选择与数据相符的关系。'],
    ['整理仪器',['撤去拉力并卸下钩码，按次序把测力计、钩码和杠杆放回原处，清理台面。'],'点整理按钮即可撤去载荷，将杠杆置于托架，钩码和测力计归位。']
  ];
  window.labManuals.lever={source:guide+'。本站将指南中的三类操作编排为七步，具体孔距、钩码质量、斜拉角和取数值为网页练习条件。',links:[[guide,official]],steps:entries.map(([ref,items,practice],i)=>({title:titles[i],ref:guide+' · '+ref,items,practice}))};
  window.leverDiagram=step=>{
    const hanging=step===3, pulling=step>=4&&step<=6, slant=step===5;
    const hi=slant?205:161;
    const device=pulling?'<path d="M205 70V87"/><rect x="197" y="87" width="16" height="18" fill="#ab9264"/><path d="M161 68L'+hi+' 28m-1 6 1-6-6 1" stroke="#286955" stroke-width="3"/>':hanging?'<path d="M53 70v17m131-17v17"/><rect x="45" y="87" width="16" height="15" fill="#ab9264"/><rect x="176" y="87" width="16" height="28" fill="#ab9264"/>':'';
    return '<svg viewBox="0 0 280 142" role="img" aria-label="杠杆与力臂示意"><rect width="280" height="142" fill="#eef2e8" rx="6"/><g fill="none" stroke="#475e53" stroke-width="2"><path d="M132 70l-12 23h24z" fill="#6b8a7d"/><path d="M132 93v19m-22 0h44"/><path d="M24 67h232" stroke-width="6"/>'+device+'</g><g fill="#334e44" font-size="11" font-family="sans-serif"><text x="14" y="19">'+(slant?'改变方向，比较回到水平时的拉力':pulling?'同侧向上拉，另一悬点竖直向下受力':hanging?'从支点量到钩码重力的作用线':'空载调平后再悬挂钩码')+'</text><text x="13" y="133">'+(slant?'力臂是支点到作用线的垂直距离。':'支点 O　　　　相邻悬点间距 2 cm')+'</text></g></svg>';
  };

  window.makeLever=function(ctx){
    const T=window.THREE, root=new T.Group();ctx.root.add(root);
    const owned=new Set(),targets=[];
    const own=res=>(owned.add(res),res);
    const mat=(color,metalness=.25,roughness=.5)=>own(new T.MeshStandardMaterial({color,metalness,roughness}));
    const green=mat(0x496e62), steel=mat(0xb4c1c1,.75,.29),brass=mat(0xd3ac66,.64,.37),ink=mat(0x354340),cream=mat(0xf4eaca,.08),red=mat(0xa5382d),wood=mat(0x9b7854,.04,.72);
    function group(parent=root){const g=new T.Group();parent.add(g);return g;}
    function mesh(parent,geometry,m,x,y,z){const o=new T.Mesh(own(geometry),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
    const box=(parent,w,h,d,m,x,y,z)=>mesh(parent,new T.BoxGeometry(w,h,d),m,x,y,z);
    const cyl=(parent,top,bottom,h,m,x,y,z,n=24)=>mesh(parent,new T.CylinderGeometry(top,bottom,h,n),m,x,y,z);
    const ring=(parent,r,t,m,x,y,z)=>mesh(parent,new T.TorusGeometry(r,t,6,20),m,x,y,z);
    const pitch=.233,pivotY=.89,beamZ=.06,pinZ=.128;
    const base=box(root,.97,.10,.71,green,0,.05,-.13);
    cyl(root,.075,.092,.78,steel,0,.48,-.10);
    const bearing=cyl(root,.088,.088,.25,green,0,pivotY,-.015);bearing.rotation.x=Math.PI/2;
    const beam=group();beam.position.set(0,pivotY,beamZ);
    box(beam,2.58,.115,.088,cream,0,0,0);
    // The face is printed on the wood, with matching hook pins at every graduation.
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=80;
    const c=canvas.getContext('2d');c.fillStyle='#efe2bd';c.fillRect(0,0,1024,80);c.fillStyle='#2f4038';c.textAlign='center';c.font='bold 34px sans-serif';
    for(let i=-5;i<=5;i++){const x=512+i*pitch/2.58*1024;c.fillRect(x-2,54,4,26);c.fillText(i===0?'O':String(Math.abs(i)*2),x,43);}
    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;
    const faceMat=own(new T.MeshStandardMaterial({map,roughness:.8}));
    mesh(beam,new T.PlaneGeometry(2.58,.115),faceMat,0,0,.0445);
    const rightPins=[];
    for(let i=-5;i<=5;i++){
      const pin=cyl(beam,i===0?.038:.017,i===0?.038:.017,.058,i===0?green:steel,i*pitch,0,.067,14);pin.rotation.x=Math.PI/2;
      if(i>0){pin.userData.action='pin-'+i;pin.userData.label='悬挂到右侧第 '+i+' 格';rightPins.push(pin);}
    }
    const ends=[-1,1].map(side=>{
      const screw=cyl(beam,.018,.018,.18,steel,side*1.34,0,0);screw.rotation.z=Math.PI/2;
      const nut=cyl(beam,.054,.054,.068,brass,side*1.36,0,0,8);nut.rotation.z=Math.PI/2;return nut;
    });
    const tray=box(root,.77,.055,.45,wood,-1.12,.0275,.57);
    const trayY=.055;
    function weight(){
      const g=group();ring(g,.033,.007,steel,0,-.032,0);
      cyl(g,.014,.014,.032,steel,0,-.074,0);
      cyl(g,.074,.078,.092,brass,0,-.134,0);
      cyl(g,.078,.078,.012,steel,0,-.18,0);
      ring(g,.023,.005,steel,0,-.202,0);
      return g;
    }
    const masses=Array.from({length:4},weight);
    // Idle hook weights stand upright in a drilled storage rack.
    box(root,.72,.075,.22,green,tray.position.x,trayY+.0375,tray.position.z);
    const mastX=1.42,mastZ=-.39;
    box(root,.50,.09,.52,green,mastX,.045,mastZ);
    cyl(root,.025,.033,1.94,steel,mastX,1.06,mastZ);
    const holder=group();cyl(holder,.055,.055,.085,green,0,0,0);
    const guideArm=cyl(root,.019,.019,1,steel,0,0,0);
    const gauge=group(); // Local origin is the bottom hook near the beam attachment.
    ring(gauge,.034,.007,steel,0,.025,0);
    cyl(gauge,.012,.012,.070,steel,0,.090,0);
    box(gauge,.35,.50,.075,green,0,.365,0);
    const dial=document.createElement('canvas');
    dial.width=340;dial.height=480;
    const print=dial.getContext('2d');
    print.fillStyle='#fff7db';print.fillRect(0,0,dial.width,dial.height);
    print.fillStyle='#182d28';print.font='bold 51px sans-serif';print.textAlign='center';
    print.fillText('N',244,52);
    print.textBaseline='middle';print.textAlign='right';print.font='bold 60px sans-serif';
    const dialTop=.605;
    for(let i=0;i<=20;i++){
      const y=(dialTop-.524+i*.016)*1000;
      const major=i%5===0;
      print.fillRect(major?192:220,y-(major?3:2),major?66:38,major?6:4);
      if(major)print.fillText(String(i/10),171,y);
    }
    const dialMap=own(new T.CanvasTexture(dial));dialMap.colorSpace=T.SRGBColorSpace;
    const dialMat=own(new T.MeshStandardMaterial({map:dialMap,roughness:.85}));
    mesh(gauge,new T.PlaneGeometry(.324,.48),dialMat,0,.365,.0387);
    const marker=box(gauge,.063,.010,.010,red,.115,.524,.045);
    ring(gauge,.031,.007,steel,0,.631,0);
    const axle=new T.Vector3(0,1,0);
    function bridge(rod,a,b){const delta=b.clone().sub(a);rod.position.copy(a).addScaledVector(delta,.5);rod.scale.y=delta.length();rod.quaternion.setFromUnitVectors(axle,delta.normalize());}

    const trials=[{left:1,hole:4,right:2},{left:1,hole:2,right:2},{left:2,hole:2,right:2}];
    const weightN=.5,loadHole=4,pullHole=2;
    let stage,trial,rightHole,nut,zero,pull,angle,rows,done;
    function round(n){return Math.round(n*100)/100;}
    function arm(){return pullHole*2*Math.cos((stage===5?60:0)*Math.PI/180);}
    function tilt(){
      if(stage<=2)return (nut-2)*-.047;
      if(stage===3){const t=trials[trial];return Math.tanh((t.left*t.hole-t.right*rightHole)*.43)*.22;}
      if(stage===4||stage===5)return Math.tanh((pull*arm()-weightN*loadHole*2)*.6)*.21;
      return 0;
    }
    function location(hole){return new T.Vector3(hole*pitch*Math.cos(angle),pivotY+hole*pitch*Math.sin(angle),pinZ);}
    function sync(){
      angle=tilt();beam.rotation.z=angle;ends[1].position.x=1.32+nut*.029;
      let left=[],right=[];
      if(stage===3){const t=trials[trial];left=Array(t.left).fill(-t.hole);right=Array(t.right).fill(rightHole);}
      if(stage===4||stage===5||stage===6||stage===7&&!done)right=[loadHole];
      const both=[...left,...right];
      masses.forEach((g,i)=>{
        if(i>=both.length){g.position.set(-1.39+i*.18,trayY+.075+.186,.57);return;}
        const p=location(both[i]);const level=i<left.length?i:i-left.length;
        // Successive closed eyes and hooks overlap mechanically. The weights remain plumb.
        g.position.set(p.x,p.y-level*.204,p.z);
      });
      const engaged=stage>=4&&!done;
      const beta=engaged&&stage>=5?Math.PI/3:0;
      if(engaged){const p=location(pullHole);gauge.position.copy(p);}else gauge.position.set(mastX,.87,mastZ+.21);
      gauge.rotation.z=-beta;
      marker.position.y=.524-(stage===1?zero*.1:(engaged?pull:0))*.16;
      const head=new T.Vector3(0,.66,0).applyAxisAngle(new T.Vector3(0,0,1),-beta).add(gauge.position);
      holder.position.set(mastX,head.y,mastZ);bridge(guideArm,holder.position,head);
      if(done){beam.visible=false;storedBeam.visible=true;}
      else{beam.visible=true;storedBeam.visible=false;}
    }
    // Two pads support the removed lever on the worktop after the experiment.
    const storedBeam=group();storedBeam.visible=false;
    for(const x of [-.95,.95])box(storedBeam,.11,.13,.17,green,x,.065,.31);
    const resting=beam.clone(true);resting.position.set(0,.188,.31);storedBeam.add(resting);
    const btn=(id,label,primary=true)=>({id,label,primary});
    const ctl=(id,label,min,max,step,value,unit)=>({id,label,min,max,step,value,unit});
    function gaugeSvg(force){
      const x=v=>35+(v+.2)*83;
      let ticks='';
      for(let i=-2;i<=20;i++){
        const n=i/10,major=i%5===0;
        ticks+='<path d="M'+x(n)+' 39v-'+(major?14:7)+'" stroke="#466254"/>';
        if(major)ticks+='<text x="'+x(n)+'" y="20" text-anchor="middle">'+n+'</text>';
      }
      return '<figure class="instrument-detail"><figcaption>弹簧测力计 · 正视刻度</figcaption><svg viewBox="0 0 268 58" role="img" aria-label="弹簧测力计刻度示数 '+round(force)+' 牛顿"><g fill="#344e43" font-size="11">'+ticks+'<text x="242" y="23">N</text><path d="M'+(x(force)-4)+' 52l4-12 4 12z" fill="#a13e31"/></g></svg></figure>';
    }
    function panel(){
      targets.length=0;
      if(stage===2)targets.push(base,bearing);
      if(stage===3)targets.push(...rightPins);
      const actions=[],controls=[],metrics=[],t=trials[trial];
      let instruction='',note='',detailSvg;
      if(stage===1){instruction='空载测力计已竖直悬挂。调节零点，使红色指针与 0 N 对齐。';controls.push(ctl('zero','调零偏差',-2,2,1,zero,' 格'));actions.push(btn('lockZero','确认零位'));detailSvg=gaugeSvg(zero*.1);}
      else if(stage===2){instruction='先保持杠杆空载，移动右端螺母，将横梁调至水平。';controls.push(ctl('nut','右端螺母位置',0,4,1,nut,' 格'));actions.push(btn('lockBeam','锁定空载平衡'));note='横梁较高的一侧需要增加其力矩。';}
      else if(stage===3){
        instruction='第 '+(trial+1)+' 组：左侧 '+t.left+' 枚钩码挂在第 '+t.hole+' 格，右侧挂 '+t.right+' 枚。移动右侧钩码，使横梁水平后记录。';
        controls.push(ctl('hole','右侧钩码距支点',1,5,1,rightHole,' 格'));actions.push(btn('record','记录这组数据'));note='每格 2 cm；每枚钩码重 0.5 N（模型取 g≈10 N/kg）。';
      }else if(stage===4||stage===5){
        instruction='右侧第 4 格挂一枚钩码。保持第 2 格的拉点，'+(stage===4?'竖直向上拉':'让测力计向右倾斜，与竖直方向成 60°')+'，调到横梁水平时记录。';
        controls.push(ctl('pull','调节拉力',0,2,.1,pull,' N'));actions.push(btn('record','记录拉力与力臂'));detailSvg=gaugeSvg(pull);note='两次保持同一载荷和拉点，观察所需拉力如何变化。';
      }else if(stage===6){instruction='结合三组钩码数据和两组测力计数据，哪一项适用于所有平衡状态？';actions.push(btn('product','F₁ × l₁ = F₂ × l₂'),btn('forces','F₁ = F₂',false));}
      else{instruction=done?'杠杆已卸下，钩码与测力计已归位。':'卸下钩码，移回测力计，将杠杆放到支承垫上。';if(!done)actions.push(btn('clean','卸载并整理'));}
      if(!done)metrics.push({label:'杠杆姿态',value:Math.abs(tilt())<.001?'水平':tilt()>0?'左低右高':'左高右低'});
      if(stage===3)metrics.push({label:'右侧悬点',value:rightHole*2+' cm'});
      if(stage===4||stage===5)metrics.push({label:'拉力方向',value:stage===4?'竖直向上':'与竖直成 60°'});
      metrics.push({label:'已记录',value:rows.length+' / 5 组'});
      ctx.ui({title:done?'实验完成':titles[stage-1],step:stage,total:7,instruction,actions,controls,metrics,note,detailSvg,
        table:{headers:['实验','F₁ / N','l₁ / cm','F₂ / N','l₂ / cm'],rows:rows.map(row=>[...row])}});
    }
    function act(id,value){
      if(done)return;
      if(stage===3 && /^pin-[1-5]$/.test(id)){value=Number(id.slice(4));id='hole';}
      if(id==='zero'&&stage===1)zero=Math.round(value);
      else if(id==='nut'&&stage===2)nut=Math.round(value);
      else if(id==='hole'&&stage===3)rightHole=Math.round(value);
      else if(id==='pull'&&(stage===4||stage===5))pull=round(value);
      else if(stage===1&&id==='lockZero'){if(zero!==0)return ctx.toast('红色指针还没有对准零刻度。');stage++;}
      else if(stage===2&&id==='lockBeam'){if(Math.abs(tilt())>.001)return ctx.toast('横梁仍有倾斜，再调节端部螺母。');stage++;}
      else if(stage>=3&&stage<=5&&id==='record'){
        if(Math.abs(tilt())>.001)return ctx.toast('先使横梁水平，再记录这一次的平衡数据。');
        if(stage===3){
          const t=trials[trial];rows.push(['钩码 '+(trial+1),t.left*weightN,2*t.hole,t.right*weightN,2*rightHole]);
          if(trial<2){trial++;rightHole=5;}else{stage++;pull=0;}
        }else{rows.push([stage===4?'竖拉':'斜拉',pull,round(arm()),weightN,2*loadHole]);stage++;}
      }else if(stage===6&&id==='forces')return ctx.toast('看看第一组：两侧的力不同，杠杆仍然水平。');
      else if(stage===6&&id==='product')stage++;
      else if(stage===7&&id==='clean'){done=true;sync();panel();ctx.complete('已记录三组钩码与两组拉力数据。同一拉点斜拉时，力臂从 4 cm 减为 2 cm，所需拉力由 1 N 增至 2 N。');return;}
      else return;
      sync();panel();
    }
    function reset(){stage=1;trial=0;rightHole=5;nut=0;zero=1;pull=0;rows=[];done=false;sync();panel();}
    function dispose(){ctx.root.remove(root);owned.forEach(res=>res.dispose());}
    [base,bearing].forEach(o=>{o.userData.action='lockBeam';});
    reset();return {act,reset,targets,update(){},dispose};
  };
})();
