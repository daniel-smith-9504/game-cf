(() => {
  'use strict';
  // 按机型类别布置原创仪表台。外部视野、画面单位和飞行数据仍由游戏提供。
  const layouts = {
    jet: {
      paint: 0x2a3135, trim: 0x646e71, width: .93, height: 1.03, upper: -.30,
      screens: [['engine', -.602, -.693, .47, .39], ['flight', 0, -.693, .54, .39], ['route', .602, -.693, .47, .39]],
      keys: ['COM', 'NAV', 'FPL', '1', '2', '3', '4', '5', '6', 'ENT'],
      controls: ['LIGHTS', 'FUEL', 'DISPLAYS', 'TRIM', 'COMMS', 'POWER'], standby: ['speed', 'altitude', 'load']
    },
    trainer: {
      paint: 0x485052, trim: 0x9ba3a0, width: .83, height: 1.05, upper: -.31,
      screens: [['flight', 0, -.68, .52, .43], ['engine', -.61, -.712, .445, .37], ['route', .61, -.712, .445, .37]],
      keys: ['COM', 'NAV', 'FPL', 'ENT'], controls: ['LIGHTS', 'RADIO', 'AUX', 'TRIM', 'BUS'],
      standby: ['speed', 'altitude', 'vertical', 'load']
    },
    heavy: {
      paint: 0x4c4840, trim: 0x8f8679, width: 1.23, height: .93, upper: -.37,
      screens: [['flight', -.54, -.711, .28, .36], ['route', -.18, -.711, .28, .36],
        ['engine', .18, -.711, .28, .36], ['flight', .54, -.711, .28, .36]],
      keys: ['COM', 'NAV', 'FPL', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'CLR', 'ENT'],
      controls: ['LIGHTS', 'ELECTRIC', 'FUEL', 'TRIM', 'RADIO', 'PANEL'], standby: ['altitude', 'vertical']
    },
    heli: {
      paint: 0x343b30, trim: 0x798473, width: 1.05, height: 1.03, upper: -.41,
      screens: [['engine', -.57, -.76, .435, .36], ['flight', 0, -.76, .51, .36], ['route', .57, -.76, .435, .36]],
      keys: ['COM', 'NAV', 'FPL', '1', '2', '3', '4', '5', '6', 'ENT'],
      controls: ['LIGHTS', 'ELECTRIC', 'PANEL', 'TRIM', 'RADIO'], standby: ['speed', 'altitude', 'vertical']
    }
  };

  window.createPilotCockpit = (T, role = 'jet') => {
    const layout = layouts[role] || layouts.jet;
    const root = new T.Group();
    root.name = '三维飞行员座舱';
    root.userData.cockpitRole = role;
    root.visible = false;
    let host = root;
    const boxGeometry = new T.BoxGeometry(1, 1, 1);
    const knobGeometry = new T.CylinderGeometry(.022,.026,.021,12);
    const tier = window.AirshowQuality.renderTier;
    const rad = Math.PI / 180;
    const displayScale = { ultralow: .50, low: .625, medium: .75, high: 1 }[tier];
    // 舱内漫反射补偿只影响饰板材质，保持风挡外的自然光和天空曝光。
    const paint = new T.MeshStandardMaterial({color:layout.paint,roughness:.76,metalness:.19,
      emissive:layout.paint,emissiveIntensity:.30});
    const edge = new T.MeshStandardMaterial({color:layout.trim,roughness:.56,metalness:.45,
      emissive:layout.trim,emissiveIntensity:.13});
    const black = new T.MeshStandardMaterial({color:0x10181d,roughness:.85});
    const rubber = new T.MeshStandardMaterial({color:0x242e31,roughness:.93,emissive:0x0f1416});
    const fastener = new T.MeshStandardMaterial({color:0xb2bab6,roughness:.50,metalness:.65,emissive:0x58615e});
    const enamel = new T.MeshStandardMaterial({color:0x3d4746,roughness:.70,metalness:.22});
    const amber = new T.MeshStandardMaterial({color:0xad7044,roughness:.66,metalness:.22});
    const liner = new T.MeshStandardMaterial({color:0x343b3b,roughness:.95,emissive:0x151a19,
      emissiveIntensity:.30,side:T.DoubleSide});
    const glazing = new T.MeshBasicMaterial({color:0x87adbd,transparent:true,opacity:.047,
      side:T.DoubleSide,depthWrite:false,fog:false});
    const gasket = new T.MeshStandardMaterial({color:0x222827,roughness:.91,side:T.DoubleSide});
    function applyFinish(shader){
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cockpitSurface;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ncockpitSurface=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 cockpitSurface;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          float grain=fract(sin(dot(floor(cockpitSurface*470.),vec3(17.3,41.7,79.9)))*43758.5);
          float detail=1.-smoothstep(.001,.009,length(fwidth(cockpitSurface)));
          diffuseColor.rgb*=1.+(grain-.5)*.055*detail;`);
    }
    function box(material,x,y,z,w,h,d) {
      const mesh=new T.Mesh(boxGeometry,material);
      mesh.scale.set(w,h,d);
      mesh.position.set(x,y,z);host.add(mesh);return mesh;
    }
    function rail(points,radius,material) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const mesh=new T.Mesh(new T.TubeGeometry(curve,64,radius,8,false),material);
      root.add(mesh);return mesh;
    }
    function bezel(x,y,z,w,h) {
      const shape=new T.Shape(),r=.018,a=-w/2,b=-h/2;
      shape.moveTo(a+r,b);shape.lineTo(a+w-r,b);shape.quadraticCurveTo(a+w,b,a+w,b+r);
      shape.lineTo(a+w,b+h-r);shape.quadraticCurveTo(a+w,b+h,a+w-r,b+h);
      shape.lineTo(a+r,b+h);shape.quadraticCurveTo(a,b+h,a,b+h-r);shape.lineTo(a,b+r);shape.quadraticCurveTo(a,b,a+r,b);
      const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.007,bevelThickness:.005,bevelSegments:2,steps:1}),paint);
      mesh.position.set(x,y,z);host.add(mesh);return mesh;
    }
    function shell(points,depth,material,name,parent=host){
      const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();
      const mesh=new T.Mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:4,steps:1,curveSegments:24}),material);
      mesh.name=name;parent.add(mesh);return mesh;
    }
    function surface(rows, material, name, parent = root) {
      const points = rows.flat();
      const columns = rows[0].length;
      const indices = [];
      for (let j=0;j<rows.length-1;j++) for (let i=0;i<columns-1;i++) {
        const a=j*columns+i, b=a+columns;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const result = new T.Mesh(geometry,material);
      result.name = name;
      parent.add(result);
      return result;
    }

    const cabin = role === 'heavy' || role === 'heli';
    const sideWidth = ({jet:1.10,trainer:.98,heavy:1.45,heli:1.25})[role] ?? 1.10;
    const profiles = [
      {z:-2.21,w:sideWidth*1.00,sill:-.60,rise:1.50,sweep:.36},
      {z:-1.63,w:sideWidth*1.10,sill:-.55,rise:1.52,sweep:.11},
      {z:-.52,w:sideWidth,sill:-.49,rise:1.52,sweep:0},
      {z:.64,w:sideWidth*.94,sill:-.46,rise:1.55,sweep:0},
      {z:1.20,w:sideWidth*.91,sill:-.47,rise:1.48,sweep:0}
    ];
    function windowPoint({z,w,sill,rise,sweep},angle) {
      return [Math.sin(angle)*w,sill+Math.pow(Math.max(0,Math.cos(angle)),cabin?.42:.79)*rise,
        z+Math.abs(Math.sin(angle))*sweep];
    }
    const angles = Array.from({length:29},(_,i)=>(i/28-.5)*Math.PI);
    const panes = profiles.map(profile=>angles.map(angle=>windowPoint(profile,angle)));
    // 前风挡、顶部和侧窗沿同一组窗槛截面连接，任意观察角度都能看到连续内框。
    const glass = surface(panes,glazing,'连贯的前风挡及侧窗');
    glass.renderOrder = 10;
    const frameDepth = cabin ? .076 : .055;
    surface([panes[0],panes[0].map(([x,y,z])=>[x*.975,y-frameDepth,z+.055])],gasket,'前风挡边框蒙皮');
    const front = panes[0];
    const paneBottom = front.map(([x,,z])=>[x,-.52+Math.abs(x/sideWidth)*.05,z-.09]);
    const frontGlass = surface([front,paneBottom],glazing,'前风挡透明内片');
    frontGlass.renderOrder = 11;
    const frontCenter = front.slice(4,-4);
    rail(front,cabin?.019:.012,gasket);
    rail(frontCenter.map(([x,y,z])=>[x*.996,y-.012,z+.006]),.004,edge);
    rail(panes[4],cabin?.043:.033,gasket);
    if (cabin) {
      // 运输机和直升机的立柱从顶框落到侧窗槛，保留正前方透明区域。
      for (const side of [-1,1]) {
        const column = [
          windowPoint(profiles[0],side*(role==='heavy'?.51:.47)),
          windowPoint(profiles[0],side*(role==='heavy'?.92:.87)),
          windowPoint(profiles[1],side*1.22),
          windowPoint(profiles[1],side*Math.PI/2)
        ];
        rail(column,role==='heli'?.031:.027,gasket);
        rail(column.map(([x,y,z])=>[x*.971,y-.006,z+.010]),.006,edge);
        rail(panes[3].slice(side<0?0:21,side<0?8:29),.019,gasket);
      }
      surface([panes[2].slice(10,19),panes[3].slice(10,19)].map(row=>row.map(([x,y,z])=>[x,y-.019,z])),
        gasket,'顶部风挡横梁');
    }

    // 侧窗槛的内衬延伸到脚舱和后隔框，前后视角共用同一封闭截面。
    for (const side of [-1,1]) {
      const sill = panes.map(row=>row[side<0?0:row.length-1]);
      const trim = sill.map(([x,y,z])=>[x-side*.065,y-.032,z]);
      rail(sill,.045,gasket);
      rail(trim,.013,edge);
      surface(sill.map(([x,y,z])=>[[x,y,z],[x-side*.09,y-.13,z],
        [x-side*.12,-1.05,z],[x-side*.32,-1.94,z]]),liner,'座舱内侧壁');
      for (const i of [1,2,3]) {
        const [x,y,z]=trim[i];
        const latch=box(edge,x-side*.038,y-.047,z+.01,.075,.045,.048);
        latch.rotation.z=side*.23;
      }
    }
    const floor = box(gasket,0,-1.91,-.42,sideWidth*1.74,.12,3.10);
    floor.name = '封闭防滑脚舱底板';
    const footwell = shell([[-1.18,-.71],[0,-.50],[1.18,-.71],[1.22,-1.98],[-1.22,-1.98]],
      .09,gasket,'前脚舱动作隔框',root);
    footwell.position.z = -2.12;
    footwell.scale.x = sideWidth;
    const rear = shell([[-1.20,-.49],[0,-.33],[1.20,-.49],[1.12,-1.99],[-1.12,-1.99]],
      .14,gasket,'座椅后隔框',root);
    rear.position.z = 1.02;
    rear.scale.x = sideWidth;
    const seatFront = shell([[-.40,-1.19],[-.34,-1.02],[.34,-1.02],[.40,-1.19],[.30,-1.38],[-.30,-1.38]],
      .27,liner,'座椅前缘及织物',root);
    seatFront.position.z = -.51;
    const seatBase = box(rubber,0,-1.57,-.16,.88,.26,.56);
    seatBase.name='座椅下支座';
    for(const side of [-1,1]) {
      const foot = box(edge,side*.24,-1.55,-1.20,.205,.17,.040);
      foot.name = '脚舵踏板';
      foot.rotation.x=-.37;
      const footHinge = box(gasket,side*.24,-1.80,-1.25,.222,.13,.249);
      footHinge.name='脚舵踏板固定座';
      const footArm = box(edge,side*.24,-1.68,-1.25,.044,.195,.042);
      footArm.rotation.x = -.19;
      for (const offset of [-.07,.07]) {
        box(fastener,side*.24+offset,-1.74,-1.17,.017,.013,.017);
      }
      for(let i=0;i<4;i++){
        box(rubber,side*.24,-1.595+i*.031,-1.173+i*.011,.18,.008,.013).rotation.x=-.37;
      }
      const x=side*sideWidth*.77;
      const sideDeck = shell([[-.16,-.14],[-.15,.015],[.15,.015],[.20,-.135],[.15,-.25],[-.11,-.24]],
        1.08,paint,'侧台金属开关盒');
      sideDeck.position.set(x,-.60,-1.22);
      sideDeck.rotation.z=side*.10;
      for(let i=0;i<6;i++){
        const z=-1.10+i*.145;
        box(rubber,x,-.586,z,.21,.028,.090);
        const knob=new T.Mesh(knobGeometry,i===1?amber:edge);
        knob.position.set(x+(i%2?side*.036:-side*.041),-.552,z);
        root.add(knob);
        box(fastener,x+(i%2?side*.036:-side*.041),-.539,z+.003,.004,.003,.015);
        const toggle=box(enamel,x+(i%2?-side*.057:side*.054),-.55,z,.018,.043,.016);
        toggle.rotation.x = i%2 ? .30 : -.32;
      }
    }
    const dashboard = new T.Group();
    dashboard.name = '实时仪表台';
    dashboard.position.set(0,.16,-.96);
    dashboard.scale.set(layout.width,layout.height,1);
    root.add(dashboard);
    host = dashboard;

    const top = layout.upper;
    const contour=[[-1.07,-.74],[-.99,-.55],[-.84,top-.084],[-.62,top-.034],
      [-.28,top],[.28,top],[.62,top-.034],[.84,top-.084],[.99,-.55],[1.07,-.74]];
    // 遮光台由面板上沿向前风挡逐段收窄，封住仪表和机体之间的空间。
    const hood = [
      contour.map(([x,y])=>[x,y-.050,-.706]),
      contour.map(([x,y])=>[x*.99,y+.004,-.81]),
      contour.map(([x,y])=>[x*.92,y+.032,-1.08]),
      contour.map(([x,y])=>[x*.77,y-.045,-1.40])
    ];
    surface(hood,gasket,'一体式防眩遮光台',dashboard);
    surface(hood.map(line=>line.map(([x,y,z])=>[x,y-.047,z+.015])),
      gasket,'遮光台底部封边',dashboard);
    const fascia = shell([...contour,[.97,-1.21],[.71,-1.39],[-.71,-1.39],[-.97,-1.21]],
      .14,paint,'喷涂金属主面板');
    fascia.position.z=-.93;
    const lower = shell([[-.95,-1.22],[.95,-1.22],[.76,-1.48],[.53,-1.65],
      [-.53,-1.65],[-.76,-1.48]],.13,liner,'下方仪表裙板');
    lower.position.z=-.91;
    for (const side of [-1,1]) {
      const join = [
        [[side*.90,-.63,-.85],[side*1.08,-.64,-.55],[side*1.15,-.64,-.16]],
        [[side*.96,-1.08,-.85],[side*1.08,-1.10,-.55],[side*1.16,-1.09,-.16]],
        [[side*.68,-1.42,-.86],[side*.75,-1.49,-.55],[side*.81,-1.55,-.16]]
      ];
      surface(join,liner,'侧台与中央仪表台连接',dashboard);
    }
    const centerStand = shell([[-.20,-1.42],[.20,-1.42],[.28,-1.62],[.22,-1.93],
      [-.22,-1.93],[-.28,-1.62]],.30,gasket,'中央操纵台支座');
    centerStand.position.z=-.79;
    const screwGeometry = new T.CylinderGeometry(.009,.009,.005,10);
    function screw(x,y,z) {
      const screwHead = new T.Mesh(screwGeometry,fastener);
      screwHead.rotation.x = Math.PI/2;
      screwHead.position.set(x,y,z);
      dashboard.add(screwHead);
      box(black,x,y,z+.003,.011,.002,.001).rotation.z = (x+y)*3;
    }
    function screenCanvas(w=512,h=384,dynamic=false) {
      const scale = dynamic ? displayScale : 1;
      const canvas = Object.assign(document.createElement('canvas'), {width:w*scale,height:h*scale});
      const context = canvas.getContext('2d');
      context.scale(scale, scale);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      if (dynamic) {
        // 动态屏只上传当前画面一次，低档用较小画布，不为每次更新重建 mip。
        texture.generateMipmaps = false;
        texture.minFilter = T.LinearFilter;
      } else texture.anisotropy = 4;
      return {canvas,context,texture};
    }
    function face(geometry,texture,x,y,z,name,transparent=false) {
      const panel = new T.Mesh(geometry,new T.MeshBasicMaterial({
        map:texture,toneMapped:false,fog:false,transparent,depthWrite:!transparent
      }));
      panel.position.set(x,y,z);
      panel.name = name;
      dashboard.add(panel);
    }

    // 显示器共面。直接复用各自的动态画布，以页面像素呈现，避免外景降采样抹掉数字。
    const displays = document.createElement('div');
    displays.setAttribute('aria-hidden', 'true');
    displays.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;transform-origin:0 0';
    const units = 400;
    function mountDisplay(canvas,x,y,w,h) {
      canvas.style.cssText = `position:absolute;left:${(x-w*.5)*units}px;top:${(-y-h*.5)*units}px;width:${w*units}px;height:${h*units}px`;
      displays.appendChild(canvas);
    }
    const plane = new T.Matrix4().makeScale(1/units, -1/units, 1).setPosition(0,0,-.738);
    const projection = new T.Matrix4();
    function projectDisplays(container, camera, w, h) {
      if (!camera) {
        if (displays.parentNode) displays.remove();
        return;
      }
      // 应用与机舱几何相同的投影。转头、振动与加力变焦时整块表盘只更新一次变换。
      const m = projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(dashboard.matrixWorld).multiply(plane).elements;
      const x = w * .5, y = h * .5;
      displays.style.transform = 'matrix3d(' + [
        x*(m[0]+m[3]),y*(m[3]-m[1]),0,m[3],
        x*(m[4]+m[7]),y*(m[7]-m[5]),0,m[7],
        0,0,1,0,
        x*(m[12]+m[15]),y*(m[15]-m[13]),0,m[15]
      ].join(',') + ')';
      if (!displays.parentNode) container.appendChild(displays);
    }

    // 表框刻字、倒角高光和旋钮刻线共用一张静态贴图，不随仪表重绘。
    const plate=screenCanvas(1800*displayScale,800*displayScale);
    const etch=plate.context;
    etch.scale(displayScale,displayScale);
    etch.translate(900,-390);
    etch.textAlign='center';
    etch.font='bold 21px Arial';
    function trim(x,y,w,h,depth,color) {
      etch.beginPath();etch.moveTo(x+depth,y);etch.lineTo(x+w-depth,y);
      etch.lineTo(x+w,y+depth);etch.lineTo(x+w,y+h-depth);etch.lineTo(x+w-depth,y+h);
      etch.lineTo(x+depth,y+h);etch.lineTo(x,y+h-depth);etch.lineTo(x,y+depth);
      etch.closePath();etch.fillStyle=color;etch.fill();
    }
    function steel(y,h) {
      const ramp=etch.createLinearGradient(0,y,0,y+h);
      ramp.addColorStop(0,'#728084');ramp.addColorStop(.045,'#313d42');
      ramp.addColorStop(.55,'#1d292e');ramp.addColorStop(.975,'#121b20');
      ramp.addColorStop(1,'#455357');return ramp;
    }
    function cap(x,y,w,h) {
      trim(x-w/2,y-h/2,w,h,4,'#030609');
      trim(x-w/2+2,y-h/2+1,w-4,h-6,3,steel(y-h/2,h-5));
      etch.fillStyle='#9eada3';etch.fillRect(x-w*.21,y-3,w*.42,4);
    }
    function etchFrame(kind,x,y,w,h) {
      etch.save();etch.translate(x*1000,-y*1000);
      const a=w*500,b=h*500;
      trim(-a-37,-b-42,2*a+74,2*b+84,15,'#060a0b');
      trim(-a-34,-b-39,2*a+68,2*b+78,12,steel(-b-39,2*b+78));
      trim(-a-9,-b-10,2*a+18,2*b+20,6,'#4a595b');
      trim(-a-8,-b-10,2*a+16,2*b+16,5,'#020608');
      etch.clearRect(-a,-b,2*a,2*b);
      etch.fillStyle='#c3d0c9';etch.fillText(({flight:'PFD',engine:'ENG',route:'NAV'})[kind],0,-b-17);
      for(const side of [-1,1]){
        for(let i=0;i<4;i++)cap((a+21)*side,h*1000*(i*.22-.33),24,32);
        for(let i=1;i<3;i++)cap(a*i*.36*side,-b-24,a*.24,25);
        for(let i=1;i<4;i++)cap(a*(i-.5)*.275*side,b+24,a*.21,25);
        for(const row of [-1,1]){
          etch.save();etch.translate(side*(a+20),row*(b+22));
          etch.fillStyle='#090d0f';etch.beginPath();etch.arc(0,0,11,0,Math.PI*2);etch.fill();
          etch.fillStyle='#859393';etch.beginPath();etch.arc(0,-2,8,0,Math.PI*2);etch.fill();
          etch.rotate(x+y+side*row);etch.fillStyle='#181e20';etch.fillRect(-7,-2,14,4);
          etch.restore();
        }
      }
      etch.fillStyle='#93e4a9';etch.fillRect(-a*.95,b+19,19,7);
      etch.fillStyle='#d49b4d';etch.fillRect(a*.95-19,b+19,19,7);
      etch.restore();
    }
    mountDisplay(plate.canvas,0,-.79,1.8,.8);
    face(new T.PlaneGeometry(1.8,.8),plate.texture,0,-.79,-.739,'仪表框与面板丝印',true);
    if(role!=='heli')for(const side of [-1,1]){
      if(side<0&&role==='heavy')continue;
      etch.save();etch.translate(side*607,1067);
      trim(-162,-89,324,178,13,'#080c0e');
      trim(-158,-85,316,170,10,steel(-85,170));
      for(const offset of [-77,77]){
        etch.save();etch.translate(offset,12);
        etch.fillStyle='#cad6cd';etch.fillText(side<0?(offset<0?'BRT':'DIM'):(offset<0?'RNG':'CRS'),0,-60);
        etch.beginPath();for(let i=-7;i<=7;i++)mark(etch,i*20,i%2?50:42,57);
        etch.strokeStyle='#a3b8b4';etch.lineWidth=4;etch.stroke();
        etch.fillStyle='#0b1012';etch.beginPath();etch.arc(0,0,41,0,Math.PI*2);etch.fill();
        etch.globalCompositeOperation='destination-out';
        etch.beginPath();etch.arc(0,0,31,0,Math.PI*2);etch.fill();
        etch.restore();
        const x=side*.607+offset/1000;
        const knob=new T.Mesh(knobGeometry,rubber);
        knob.position.set(x,-1.079,-.722);knob.scale.set(1.5,1.6,1.5);knob.rotation.x=Math.PI/2;
        dashboard.add(knob);
        const angle=side*offset/90;
        box(fastener,x+Math.sin(angle)*.019,-1.079+Math.cos(angle)*.019,-.703,.008,.026,.003).rotation.z=-angle;
      }
      etch.restore();
    }

    const screens = new Map();
    for (const [kind,x,y,w,h] of layout.screens) {
      etchFrame(kind,x,y,w,h);
      bezel(x,y,-.79,w+.070,h+.080);
      box(black,x,y,-.751,w+.015,h+.015,.019);
      if (!screens.has(kind)) screens.set(kind, screenCanvas(512,384,true));
      const screen = screens.get(kind);
      // 各机型的面板宽高比例不同，绘制圆形量表前先抵消实体缩放。
      screen.aspect = w*layout.width*384/(h*layout.height*448);
      const {canvas, texture} = screen;
      // 运输机副驾复用主驾的贴图与读数，不增加独立的 WebGL 纹理。
      if (canvas.parentNode) {
        screen.copy = canvas.cloneNode().getContext('2d');
        mountDisplay(screen.copy.canvas,x,y,w,h);
      } else mountDisplay(canvas,x,y,w,h);
      face(new T.PlaneGeometry(w,h),texture,x,y,-.738,'多功能显示器_'+kind);
      for (const side of [-1,1]) {
        const width = w*.5+.019;
        screw(x+width*side,y+h*.5+.022,-.757);
        for (let i=0;i<4;i++) {
          const row = y + h*(.33-i*.22);
          box(rubber,x+width*side,row,-.747,.023,.023,.019);
          box(enamel,x+width*side,row,-.736,.014,.009,.003);
        }
      }
    }

    const dialRow = role === 'heli' ? -1.31 : -1.055;
    const dialOffset = role === 'heavy' ? -.54 : 0;
    const dialAspect = layout.height/layout.width;
    const standby = layout.standby.map((kind,i) => {
      const x = dialOffset + (i-(layout.standby.length-1)*.5)*.216;
      const rim = new T.Mesh(new T.CylinderGeometry(.084,.089,.028,32),edge);
      rim.scale.x = dialAspect;
      rim.rotation.x = Math.PI/2;
      rim.position.set(x,dialRow,-.75);
      dashboard.add(rim);
      const {canvas,context,texture} = screenCanvas(256,256,true);
      mountDisplay(canvas,x,dialRow,.154*dialAspect,.154);
      canvas.style.borderRadius = '50%';
      face(new T.CircleGeometry(.077,32).scale(dialAspect,1,1),texture,x,dialRow,-.732,'备用仪表_'+kind);
      screw(x+.079*dialAspect,dialRow-.073,-.752);
      return {kind,context,texture,state:''};
    });

    // 实体橡胶按键带蚀刻面和独立间隙，转钮外圈和刻线留在中控台表面。
    const keyColumns = layout.keys.length === 4 ? 4 : 5;
    const keyRows = Math.ceil(layout.keys.length/keyColumns);
    const keyWidth = role === 'heavy' ? .058 : .048;
    const keyHeight = .039;
    const keyCx = role === 'heavy' ? .21 : 0;
    const keyCy = role === 'heli' ? -1.52 : -1.29;
    bezel(keyCx,keyCy,-.74,keyWidth*keyColumns+.045,keyHeight*keyRows+.046);
    const {canvas:keyCanvas,texture:keyTexture} = screenCanvas(640,keyRows*80);
    const keyInk = keyCanvas.getContext('2d');
    keyInk.fillStyle = '#d5e0d0';
    keyInk.font = '600 38px monospace';
    keyInk.textAlign = 'center';
    keyInk.textBaseline = 'middle';
    const pixels = keyCanvas.width/keyColumns;
    layout.keys.forEach((key,i)=>{
      const column = i%keyColumns, row = Math.floor(i/keyColumns);
      box(key === 'ENT' ? enamel : rubber,keyCx+(column-(keyColumns-1)*.5)*keyWidth,
        keyCy+((keyRows-1)*.5-row)*keyHeight,-.697,keyWidth*.84,keyHeight*.77,.023);
      keyInk.fillText(key,pixels*(column+.5),(row+.5)*80);
    });
    keyTexture.needsUpdate = true;
    face(new T.PlaneGeometry(keyWidth*keyColumns,keyHeight*keyRows),keyTexture,keyCx,keyCy,-.684,'中控台按键丝印',true);

    const controlY = role === 'heli' ? -1.07 : -1.27;
    const controlWidth = role === 'heavy' ? 1.65 : 1.48;
    const {canvas:legends,texture:legendTexture} = screenCanvas(1024,90);
    const legendInk = legends.getContext('2d');
    legendInk.fillStyle = '#adb9ad';
    legendInk.font = '31px monospace';
    legendInk.textAlign = 'center';
    layout.controls.forEach((label,i) => {
      const relative = (i+.5)/layout.controls.length;
      const x = (relative-.5)*controlWidth;
      const y = controlY - Math.abs(x)*.2;
      box(black,x,y,-.77,.109,.065,.022);
      const dial = new T.Mesh(knobGeometry,i===0 ? amber : edge);
      dial.rotation.x = Math.PI/2;
      dial.position.set(x,y,-.749);
      dashboard.add(dial);
      box(fastener,x,y+.006,-.735,.003,.013,.002);
      legendInk.fillText(label,relative*legends.width,53);
    });
    legendTexture.needsUpdate = true;
    face(new T.PlaneGeometry(controlWidth,.07),legendTexture,0,controlY-.19,-.738,'面板功能丝印',true);

    for (const side of [-1,1]) {
      for (const y of [top-.17,-.92,-1.22]) screw(side*.88,y,-.766);
      const toggle = box(black,side*.83,-.98,-.75,.086,.038,.025);
      toggle.rotation.z = side*-.08;
      box(edge,side*.83,-.97,-.728,.014,.029,.016).rotation.z = side*.19;
    }
    const cautionPaint = new T.MeshBasicMaterial({color:0x372a1b,toneMapped:false});
    const caution = box(cautionPaint,.59,top-.057,-.74,.073,.020,.008);
    box(black,.59,top-.057,-.756,.092,.032,.018);

    host = root;
    const throttle = new T.Group();
    throttle.name = role === 'heli' ? '总距操作手柄' : '推力手柄';
    throttle.position.set(role==='heavy'?.10:-sideWidth*.74,role==='heavy'?-1.18:-.55,role==='heavy'?-.95:-.54);
    root.add(throttle);
    const pedestal=new T.Mesh(new T.BoxGeometry(.16,.05,.19),gasket);
    throttle.add(pedestal);
    const lever=new T.Mesh(new T.CylinderGeometry(.013,.018,.14,12),edge);
    lever.position.y=.065;
    throttle.add(lever);
    const grip=new T.Mesh(new T.CylinderGeometry(.033,.035,role==='heavy'?.18:.123,18),rubber);
    grip.rotation.z=Math.PI/2;
    grip.position.y=.137;
    throttle.add(grip);
    const stick = new T.Group();
    stick.name = role==='heavy'?'驾驶盘':'飞行操纵杆';
    stick.position.set(role==='jet'?sideWidth*.72:role==='heavy'?-.37:.08,role==='jet'?-.73:-1.30,-.70);
    root.add(stick);
    const boot = new T.Mesh(new T.CylinderGeometry(.042,.062,.068,18),rubber);
    boot.position.y=.030;
    stick.add(boot);
    const column = new T.Mesh(new T.CylinderGeometry(.019,.024,.22,16),edge);
    column.position.y=.14;
    stick.add(column);
    if (role==='heavy') {
      const yoke=[[-.15,.28,-.03],[-.13,.17,-.015],[0,.15,0],[.13,.17,-.015],[.15,.28,-.03]];
      const curve = new T.CatmullRomCurve3(yoke.map(p=>new T.Vector3(...p)));
      stick.add(new T.Mesh(new T.TubeGeometry(curve,22,.027,8,false),rubber));
    } else {
      const grip=new T.Mesh(new T.CapsuleGeometry(.030,.073,5,16),rubber);
      grip.position.set(.011,.25,-.013);
      grip.rotation.z=-.17;
      stick.add(grip);
      const trimSwitch=new T.Mesh(new T.SphereGeometry(.018,12,8),enamel);
      trimSwitch.position.set(.009,.300,.006);
      stick.add(trimSwitch);
    }

    if (role === 'jet' || role === 'trainer') {
      // 组合玻璃由低底座夹持，上缘保持透明，仅保留很细的玻璃反光。
      const hud = new T.Group();
      hud.position.set(0,-.133,-1.66);
      root.add(hud);
      const holder = new T.Mesh(new T.BoxGeometry(.454,.042,.115),gasket);
      holder.position.set(0,-.033,-.015);
      hud.add(holder);
      const pane=[[-.213,0],[-.199,.23],[-.166,.27],[.166,.27],[.199,.23],[.213,0]];
      const shape=new T.Shape();
      shape.moveTo(...pane[0]);
      for (const point of pane.slice(1)) shape.lineTo(...point);
      shape.closePath();
      const combiner = new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({
        color:0xa8cbbc,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide,fog:false
      }));
      combiner.rotation.x=-.15;
      combiner.name='平视显示器组合玻璃';
      hud.add(combiner);
      const outline = new T.BufferGeometry().setFromPoints(pane.map(([x,y])=>new T.Vector3(x,y*Math.cos(.15),-y*Math.sin(.15))));
      const bevelLight = new T.LineLoop(outline,new T.LineBasicMaterial({color:0xaccdbf,transparent:true,opacity:.34,depthWrite:false}));
      hud.add(bevelLight);
      for(const side of [-1,1]){
        const support = new T.Mesh(new T.BoxGeometry(.032,.076,.077),rubber);
        support.position.set(side*.204,.001,0);
        support.rotation.z=side*-.13;
        hud.add(support);
      }
    }

    let lastTime = -Infinity, lastRoute = null, lastGear, mapPoints = [];
    const rounded = Math.round, clamp = T.MathUtils.clamp;
    const white = '#f3fffd', hudInk = '#a0fab4', secondaryInk = '#b7f1cc', hudWarn = '#ffcd66', lcd = '#051015';
    const headingText = value => String(rounded(value) % 360).padStart(3, '0');
    const screenInterval = tier === 'ultralow' || tier === 'low' ? .14 : .10;
    const gearText = { down:'DN', up:'UP', transit:'↕' };
    function label(c, value, x, y, size, color = white, width = 448) {
      c.fillStyle = color;
      c.font = 'bold ' + size + 'px Arial, sans-serif';
      c.fillText(String(value),x,y,width);
    }
    function arc(c,x,y,r,start,end,color,width) {
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      c.arc(x,y,r,(start-90)*rad,(end-90)*rad);c.stroke();
    }
    function mark(c,angle,inner,outer) {
      const x=Math.sin(angle*rad), y=-Math.cos(angle*rad);
      c.moveTo(x*inner,y*inner);c.lineTo(x*outer,y*outer);
    }

    // 刻度带随连续读数移动，固定窗只显示整数。中间尖角与飞机基准线等高。
    function tape(c,right,value,step,warning,reference) {
      const x=right?400:48, edge=right?352:96;
      c.fillStyle='rgba(3,19,27,.81)';c.fillRect(x-48,0,96,384);
      c.fillStyle='#a6bbc4';c.fillRect(edge-2,0,4,384);
      const first=Math.floor(value/step);
      for(let i=first-2;i<=first+3;i++){
        if(i<0&&!right)continue;
        const y=192+(value/step-i)*82;
        c.fillStyle=white;
        c.fillRect(edge,y-2,right?19:-19,4);
        c.fillRect(edge,y+39,right?10:-10,4);
        if(y>66 && y<324 && Math.abs(192-y)>65)label(c,i*step,x+(right?8:-8),y+11,32,white,68);
      }
      if(reference){
        const y=192+(value-reference)*82/step;
        c.fillStyle=secondaryInk;c.fillRect(68,y-5,37,10);
      }
      c.fillStyle='#0e2735';c.fillRect(x-48,0,96,50);c.fillRect(x-48,339,96,45);
      label(c,right?'ALT':'SPD',x,39,39,secondaryInk,80);
      c.fillRect(x-48,339,96,3);
      label(c,right?'M':'KM/H',x,375,31,secondaryInk,82);
      const digits=String(rounded(value));
      const width=digits.length>4?145:digits.length===4?129:113;
      c.save();
      if(right){c.translate(448,0);c.scale(-1,1);}
      c.beginPath();c.moveTo(1,144);c.lineTo(width,144);c.lineTo(width,173);c.lineTo(width+18,192);
      c.lineTo(width,211);c.lineTo(width,240);c.lineTo(1,240);c.closePath();
      c.fillStyle=lcd;c.fill();c.lineWidth=4;c.strokeStyle=warning?hudWarn:white;c.stroke();
      c.restore();
      label(c,digits,right?448-width/2:width/2,219,79,warning?hudWarn:white,width-9);
    }

    function drawFlight(c,r,t,aspect,compact) {
      // 地平仪按机身姿态反向滚转。倒飞、垂直爬升时仍按同一规则绘制。
      c.save();c.translate(224,192);c.scale(1/aspect,1);
      c.save();c.rotate(-r.bank*rad);c.translate(0,r.pitch*6.7);
      const horizon=c.createLinearGradient(0,-196,0,196);
      horizon.addColorStop(0,'#11528a');horizon.addColorStop(.50,'#398fcd');
      horizon.addColorStop(.50,'#986234');horizon.addColorStop(1,'#583722');
      c.fillStyle=horizon;c.fillRect(-350,-960,700,1920);
      c.fillStyle=white;c.fillRect(-350,-3,700,6);
      for(let i=-90;i<=90;i+=5){
        if(!i || Math.abs(i-r.pitch)>16)continue;
        const y=-i*6.7;
        if(i%10){c.fillRect(-23,y-2,46,4);continue;}
        c.fillRect(-55,y-2,110,4);
        for(const side of [-1,1]){
          c.fillRect(side*55,y,-side*4,Math.sign(i)*9);
          if(!compact)label(c,Math.abs(i),side*77,y+9,24);
        }
      }
      c.restore();
      arc(c,0,0,149,-51,51,white,3);
      c.beginPath();
      for(let i=-50;i<=50;i+=10)mark(c,i,149,i%30?162:174);
      c.strokeStyle=white;c.lineWidth=5;c.stroke();
      c.save();c.rotate(-r.bank*rad);
      c.fillStyle=hudWarn;c.beginPath();c.moveTo(0,-149);c.lineTo(-13,-123);c.lineTo(13,-123);c.fill();
      c.restore();
      c.beginPath();
      for(const side of [-1,1]){
        c.moveTo(side*85,0);c.lineTo(side*38,0);c.lineTo(side*38,17);
      }
      c.moveTo(-11,0);c.lineTo(11,0);
      c.lineWidth=16;c.strokeStyle=lcd;c.stroke();
      c.lineWidth=9;c.strokeStyle='#ffe069';c.stroke();
      c.restore();
      tape(c,false,r.speed,50,t.overspeed,r.rotation);
      tape(c,true,r.altitude,100,false);
      c.fillStyle='rgba(2,13,20,.84)';c.fillRect(107,323,234,61);
      const vs=rounded(r.verticalSpeed);
      label(c,'V/S',146,365,33,secondaryInk,65);
      label(c,(vs>0?'+':'')+vs,254,370,54,white,139);
    }

    function drawEngine(c,r,t,aspect) {
      // 使用真实推力百分比和机身法向过载，不推算不存在的发动机转速或油量。
      const power=clamp(r.throttle,0,1.18), end=-136+power*230;
      const ink=r.afterburner?hudWarn:hudInk;
      c.save();c.translate(150,154);c.scale(1,aspect);
      arc(c,0,0,120,-136,94,'#28534d',20);
      arc(c,0,0,120,94,136,'#925e28',20);
      arc(c,0,0,120,-136,end,ink,19);
      c.beginPath();
      for(let i=0;i<=23;i++)mark(c,-136+i*11.5,i%4?121:107,138);
      c.lineWidth=5;c.strokeStyle=white;c.stroke();
      c.save();c.rotate(end*rad);
      c.beginPath();c.moveTo(-12,-146);c.lineTo(12,-146);c.lineTo(0,-85);
      c.fillStyle=white;c.fill();c.restore();
      label(c,r.afterburner?'AB':role==='heli'?'PWR':'THR',0,-28,40,ink);
      label(c,rounded(power*100),0,48,86,white,162);
      label(c,'%',0,97,38,ink);
      c.restore();
      // 右侧分段指示保留负过载区间，零点位于量程下部。
      label(c,'G',371,54,42,secondaryInk);
      const loadColor=t.loadWarning?hudWarn:hudInk;
      for(let i=-3;i<12;i++){
        const active=i>=0?r.normalG>i:r.normalG<i+1;
        c.fillStyle=active?loadColor:'#284046';
        c.fillRect(348,190-i*11,47,8);
        if(i%3===0){
          c.fillStyle=white;c.fillRect(327,189-i*11,15,4);
          c.fillRect(401,189-i*11,15,4);
        }
      }
      label(c,r.normalG.toFixed(1),371,278,58,loadColor,138);
      c.fillStyle='#335253';c.fillRect(14,297,420,3);
      label(c,'GEAR',70,354,33,secondaryInk,94);
      label(c,gearText[r.gear]||'—',166,357,49,r.gear==='transit'?hudWarn:hudInk,79);
      label(c,'STR',260,354,33,secondaryInk,69);
      label(c,rounded(r.structure)+'%',371,356,46,r.structure<80?hudWarn:hudInk,126);
    }

    const rose = ['N','03','06','E','12','15','S','21','24','W','30','33'];
    function drawRoute(c,r,t,aspect) {
      // 机头朝上，平面航迹只用世界坐标 X/Z。跑道与航线采用同一米制比例。
      const {runway,worldMeters}=window.AirshowFlight;
      const meters=t.metersPerUnit||worldMeters, scale=126*meters/5000;
      c.save();c.translate(224,66+187*aspect);c.scale(1,aspect);
      arc(c,0,0,187,0,360,'#64929c',4);
      c.save();c.beginPath();c.arc(0,0,129,0,Math.PI*2);c.clip();
      c.fillStyle='#0a2229';c.fill();
      c.setLineDash([9,8]);arc(c,0,0,67,0,360,'#426a6d',4);c.setLineDash([]);
      c.rotate(-r.heading*rad);
      if(t.position){
        const {x,z}=t.position;
        const stripY=(runway.z-z)*scale;
        c.fillStyle='#829ea4';
        c.fillRect((-runway.length/2-x)*scale,stripY-7,runway.length*scale,14);
        c.fillStyle='#31454b';
        c.fillRect((-runway.length/2-x)*scale,stripY-4,runway.length*scale,8);
        c.strokeStyle=hudInk;c.lineWidth=6;c.beginPath();
        for(const p of mapPoints)c.lineTo((p.x-x)*scale,(p.z-z)*scale);
        c.stroke();
        if(t.nextGate){
          c.strokeStyle=hudWarn;
          c.strokeRect((t.nextGate.x-x)*scale-11,(t.nextGate.z-z)*scale-11,22,22);
        }
      }
      if(r.track!==null) {
        c.rotate(r.track*rad);c.setLineDash([15,10]);
        c.strokeStyle=secondaryInk;c.lineWidth=5;
        c.beginPath();c.moveTo(0,0);c.lineTo(0,-142);c.stroke();
      }
      c.restore();
      c.beginPath();
      for(let i=0;i<72;i++)mark(c,i*5-r.heading,187,i%2?198:209);
      c.lineWidth=4;c.strokeStyle=white;c.stroke();
      for(let i=0;i<12;i++){
        const a=(i*30-r.heading)*rad;
        if(Math.cos(a)>-.27)label(c,rose[i],Math.sin(a)*157,12-Math.cos(a)*157,i%3?33:43,i%3?white:secondaryInk);
      }
      c.strokeStyle='#ffda68';c.lineWidth=10;c.beginPath();
      c.moveTo(0,-38);c.lineTo(0,37);c.moveTo(-45,5);c.lineTo(0,-10);c.lineTo(45,5);
      c.moveTo(-16,32);c.lineTo(16,32);c.stroke();
      c.restore();
      c.fillStyle=lcd;c.fillRect(139,0,170,64);c.fillRect(0,319,448,65);
      c.strokeStyle=hudInk;c.lineWidth=4;c.strokeRect(140,-3,168,65);
      label(c,headingText(r.heading)+'°',224,51,62,hudInk);
      label(c,'HDG',58,46,38,secondaryInk);label(c,'5 KM',389,46,36,secondaryInk);
      if(t.nextGate&&Number.isFinite(t.gateDistance)){
        label(c,'WPT '+((t.nextGateIndex??t.gatesVisited??0)+1),113,366,43,hudInk,211);
        label(c,rounded(t.gateDistance*meters)+' M',331,366,46,white,190);
      } else {
        label(c,'GS',42,366,37,secondaryInk);
        label(c,r.groundSpeed===null?'—':rounded(r.groundSpeed),140,367,53,white,127);
        label(c,'TRK',259,366,37,secondaryInk);
        label(c,r.track===null?'—':headingText(r.track)+'°',372,367,51,white,129);
      }
    }

    const panels={flight:drawFlight,engine:drawEngine,route:drawRoute};

    function update(t,route,gearExtension,height) {
      if(!t)return;
      const power=clamp(t.throttle||0,0,1.18);
      const warned=t.overspeed||t.loadWarning||t.structure<80;
      caution.material.color.setHex(warned?0xe4aa48:0x30291b);
      throttle.rotation.x=.12-power*.49;
      stick.rotation.z=-(t.controls?.roll||0)*.20;
      stick.rotation.x=(t.controls?.pitch||0)*.18;
      if(route!==lastRoute){
        lastRoute=route;mapPoints=route?.getSpacedPoints(80)||[];
        lastTime=-Infinity;
      }
      const gearBand=Number.isFinite(gearExtension)?(gearExtension>=.95?2:gearExtension<=.05?0:1):-1;
      if(Math.abs(t.time-lastTime)<screenInterval&&gearBand===lastGear)return;
      lastTime=t.time;lastGear=gearBand;
      const reading=window.AirshowInstruments.read(t,gearExtension);
      const dials={speed:['SPD',reading.speed,reading.speedLimit||1600,0],altitude:['ALT',reading.altitude,3200,0],
        vertical:['V/S',reading.verticalSpeed,70,-70],load:['GZ',reading.normalG,12,-3]};
      for(const dial of standby){
        const {kind,context:c,texture}=dial;
        const [label,value,maximum,minimum]=dials[kind];
        const digits=kind==='load'?value.toFixed(1):String(rounded(value));
        const state=digits+'/'+maximum;
        if(dial.state===state)continue;
        dial.state=state;
        c.clearRect(0,0,256,256);
        c.fillStyle='#10191c';c.beginPath();c.arc(128,128,125,0,Math.PI*2);c.fill();
        c.strokeStyle='#42677a';c.lineWidth=7;c.stroke();
        c.strokeStyle='#d8e5d8';c.lineWidth=8;c.beginPath();
        for(let j=0;j<=12;j++){
          const a=(-.75+j/8)*Math.PI, outer=114;
          c.moveTo(128+Math.sin(a)*(j%3?98:84),128-Math.cos(a)*(j%3?98:84));
          c.lineTo(128+Math.sin(a)*outer,128-Math.cos(a)*outer);
        }
        c.stroke();
        const a=(-.75+clamp((value-minimum)/(maximum-minimum),0,1)*1.5)*Math.PI;
        c.strokeStyle=hudInk;c.lineWidth=8;c.beginPath();
        c.arc(128,128,77,-1.25*Math.PI,a-Math.PI/2);c.stroke();
        c.strokeStyle=hudWarn;c.lineWidth=15;c.beginPath();c.moveTo(128+Math.sin(a)*56,128-Math.cos(a)*56);
        c.lineTo(128+Math.sin(a)*113,128-Math.cos(a)*113);c.stroke();
        c.textAlign='center';c.fillStyle=white;c.font='bold 55px monospace';c.fillText(digits,128,141,124);
        c.fillStyle=hudInk;c.font='bold 41px monospace';c.fillText(label,128,200);
        texture.needsUpdate=true;
      }
      // 保留投影画布的原生清晰度，三类仪表共用同一块 448×384 的逻辑表面。
      for(const [kind,{context:c,texture,copy,aspect}] of screens){
        c.save();c.scale(512/448,1);c.textAlign='center';
        c.fillStyle=lcd;c.fillRect(0,0,448,384);
        panels[kind](c,reading,t,aspect,height<560);
        c.restore();
        if (copy) copy.drawImage(c.canvas,0,0);
        texture.needsUpdate=true;
      }
    }
    // 窄窗口适当拉宽视野，同时保留类别不同的仪表台比例。
    const fieldOfView = aspect => T.MathUtils.clamp(
      T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(39*layout.width))/
        Math.max(.25,aspect))),66,110);
    // 眼点到座舱几何的最近距离。近平面按它抬高后，高空远景的深度精度才够用。
    let eyeClearance = Infinity;
    {
      root.updateMatrixWorld(true);
      const point = new T.Vector3();
      root.traverse(object => {
        const position = object.isMesh && object.geometry?.attributes?.position;
        if (!position) return;
        for (let i = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
          eyeClearance = Math.min(eyeClearance, point.length());
        }
      });
    }
    // 示位灯和操纵件保留独立对象，固定外壳、螺钉与按键按父节点和材质合批。
    for (const group of [root, dashboard]) {
      const batches = new Map();
      for (const mesh of group.children) {
        if (!mesh.isMesh || mesh.material.transparent || mesh.children.length ||
            (mesh.geometry !== boxGeometry && mesh.geometry !== screwGeometry && mesh.geometry !== knobGeometry)) continue;
        const key = mesh.material.id + '/' + mesh.geometry.id;
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key).push(mesh);
      }
      for (const pieces of batches.values()) {
        if (pieces.length < 3) continue;
        const [sample] = pieces;
        const batch = new T.InstancedMesh(sample.geometry, sample.material, pieces.length);
        pieces.forEach((mesh, index) => {
          mesh.updateMatrix();
          batch.setMatrixAt(index, mesh.matrix);
          mesh.removeFromParent();
        });
        batch.computeBoundingSphere();
        group.add(batch);
      }
    }
    const viewOpacity = { value: 1 };
    const materials = new Set();
    root.traverse(part => { if (part.material) materials.add(part.material); });
    for (const material of materials) {
      // 实体舱内件用有序遮罩渐显，保留正确的深度遮挡。玻璃和发光线条沿用原透明度。
      const fade = material.transparent ? 'diffuseColor.a *= airshowCockpitOpacity;' : `
        if (airshowCockpitOpacity < 1.0) {
          vec2 pixel = floor(mod(gl_FragCoord.xy, 4.0));
          vec2 lo = mod(pixel, 2.0);
          vec2 hi = floor(pixel * 0.5);
          float cell = 4.0 * (2.0 * mod(lo.x + lo.y, 2.0) + lo.y) + 2.0 * mod(hi.x + hi.y, 2.0) + hi.y;
          if (airshowCockpitOpacity < (cell + 0.5) / 16.0) discard;
        }`;
      const textured=displayScale>=.75&&(material===paint||material===edge);
      material.customProgramCacheKey = () => textured ? 'cockpit-view-metal' : material.transparent ? 'cockpit-view-glass' : 'cockpit-view-solid';
      material.onBeforeCompile = shader => {
        if(textured)applyFinish(shader);
        shader.uniforms.airshowCockpitOpacity = viewOpacity;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float airshowCockpitOpacity;')
          .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${fade}`);
      };
    }
    return {root,update,fieldOfView,eyeClearance,viewOpacity,projectDisplays};
  };
})();
