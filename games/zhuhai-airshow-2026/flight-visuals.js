(() => {
  'use strict';
  const T=THREE;
  const chaseTarget = t => t?.state === 'flying'
    ? T.MathUtils.clamp(t.afterburnerLevel ?? Number(Boolean(t.afterburner)), 0, 1) : 0;

  function speedCue(telemetry, referenceSpeed) {
    if (telemetry?.state !== 'flying') return 0;
    const speed = telemetry.speed || 0;
    if (telemetry.groundRoll) return T.MathUtils.smoothstep(speed, 100, 320);
    // 用机型巡航参考比较空速，取消硬限速后仍维持各机型的速度反馈。
    const limit = Math.max(220, telemetry.overspeedLimit || referenceSpeed || 1200);
    return T.MathUtils.smoothstep(speed / limit, .22, .94);
  }

  function updateCameraSpeed(cue, telemetry, referenceSpeed, dt, reset, chase = false) {
    // 运输机、直升机的追尾镜头也响应加速，座舱和引擎尾焰仍只读取机型本身的加力状态。
    const thrust = chase && telemetry?.state === 'flying' ? telemetry.boostLevel : 0;
    const enginePower = thrust || chaseTarget(telemetry);
    const ignited = Boolean(telemetry?.state === 'flying' && (telemetry.afterburner || thrust));
    const speed = Math.max(0, telemetry?.groundSpeed ?? telemetry?.speed ?? 0);
    const airspeed = Math.max(0, telemetry?.speed ?? 0);
    const acceleration = T.MathUtils.smoothstep(Math.max(0, telemetry?.acceleration || 0), 4, 24);
    // 推力可以原地建立，镜头的速度张力要等实际移动起来后才逐渐出现。
    const speedWeight = T.MathUtils.smoothstep(telemetry?.groundRoll ? speed : airspeed, 100, 360);
    const power = enginePower * speedWeight * (.35 + acceleration * .65);
    const buffet = telemetry && !telemetry.groundRoll && telemetry.state === 'flying'
      ? T.MathUtils.clamp(telemetry.buffet || 0, 0, 1) : 0;
    if (reset) {
      // 跳转、换镜头及航门复位时直接接当前速度，不重放一次加力冲击。
      cue.age = cue.releaseAge = Infinity;
      cue.releasePower = 0;
      cue.boost = power;
      cue.buffet = 0;
      cue.ignited = ignited;
    } else if (dt > 0) {
      // 点火只触发一次计时，推力逐帧提高时不重新制造镜头冲击。
      // 收油回弹按实际建立的推力衰减，切镜、刹车和重复点按不叠加。
      if (!ignited && cue.ignited && chase && !telemetry.braking) {
        cue.releaseAge = 0;
        cue.releasePower = cue.boost;
      }
      cue.releaseAge = ignited ? Infinity : (cue.releaseAge ?? Infinity) + dt;
      cue.age = ignited && !cue.ignited ? dt : cue.age + dt;
      const spool = telemetry?.arcade ? 5.6 : power > cue.boost ? 2.8 : 3.5;
      cue.boost = T.MathUtils.damp(cue.boost, power, spool, dt);
      cue.buffet = T.MathUtils.damp(cue.buffet, buffet, 10, dt);
      cue.ignited = ignited;
    }
    // 点火冲击和持续推力独立。冲击约半秒后衰减，长按仍保持机位张力。
    const impulse = (1 - Math.exp(-cue.age * 21)) * Math.exp(-cue.age * 4.1) * 2.0;
    const returnAge = Math.max(0, cue.age - .34);
    const rebound = (1 - Math.exp(-returnAge * 8)) * Math.exp(-returnAge * 4.4) * .31;
    // 加力建立比点火慢，先给机位一次短推，再交给持续推力。机动惯性沿机身上轴响应。
    const fx = telemetry?.freeFX;
    const push = fx && ignited ? Math.max(.45, acceleration) : acceleration;
    const response = speedWeight * push * (telemetry?.groundRoll ? .20 : .65);
    cue.pull = fx && !reset ? T.MathUtils.damp(cue.pull || 0, fx.pull, 6.8, dt) : 0;
    cue.impulse = impulse * response;
    const release = cue.releaseAge ?? Infinity;
    cue.rebound = rebound * response + (chase && fx ? (cue.releasePower || 0) * .11 * (1 - Math.exp(-release * 22)) * Math.exp(-release * 5) : 0);
    cue.rush = speedCue(telemetry, referenceSpeed);
    cue.acceleration = acceleration;
  }
  function createRouteGuidance(route){
    if(!route?.curve)return null;
    const root=new T.Group();root.name='预定航线双轨';
    const pathGuide=window.AirshowFlight.createPathGuide(route);
    const segments=96,frameCount=720,halfWidth=.7,frames=[],fade=new Float32Array(segments+1);
    // 平行输送航线侧轴，垂直、倒飞及折返处不按世界上轴突然交换左右轨。
    const tangent=route.curve.getTangentAt(0).normalize(),side=new T.Vector3().crossVectors(tangent,new T.Vector3(0,1,0));
    if(side.lengthSq()<.001)side.crossVectors(tangent,new T.Vector3(0,0,1));
    side.normalize();frames.push(side.clone());
    const nextTangent=new T.Vector3(),rotation=new T.Quaternion();
    for(let i=1;i<=frameCount;i++){
      nextTangent.copy(route.curve.getTangentAt(i/frameCount)).normalize();
      rotation.setFromUnitVectors(tangent,nextTangent);side.applyQuaternion(rotation).normalize();
      frames.push(side.clone());tangent.copy(nextTangent);
    }
    for(let i=0;i<=segments;i++)fade[i]=T.MathUtils.smoothstep(i/segments,0,.08)*(1-T.MathUtils.smoothstep(i/segments,.62,1));
    const externalTint = 0x83bfb4;
    const cockpitTint = 0xa0edc2;
    const bottomFade = { value: new T.Vector2(-2, -1) };
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
      uniforms: {
        tint: { value: new T.Color(externalTint) }, outline: { value: new T.Color(0x102c38) },
        opacity: { value: .88 }, viewport: { value: new T.Vector2(1, 1) },
        guideBottomFade: bottomFade,
      },
      vertexShader: `
        attribute vec3 guideTangent;
        attribute float guideSide, guideFade;
        uniform vec2 viewport;
        varying float routeFade, lateral;
        void main() {
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 ahead = projectionMatrix * modelViewMatrix * vec4(position + guideTangent, 1.0);
          vec2 delta = (ahead.xy * clip.w - clip.xy * ahead.w) * viewport;
          vec2 normal = vec2(-delta.y, delta.x) / max(length(delta), .0001);
          clip.xy += normal * guideSide * 4.4 / viewport * clip.w;
          gl_Position = clip;
          routeFade = guideFade;
          lateral = guideSide;
        }`,
      fragmentShader: `
        uniform vec3 tint, outline;
        uniform float opacity;
        uniform vec2 guideBottomFade;
        varying float routeFade, lateral;
        void main() {
          float width = abs(lateral);
          float core = 1.0 - smoothstep(.35, .65, width);
          float alpha = opacity * routeFade * (1.0 - smoothstep(.82, 1.0, width));
          alpha *= smoothstep(guideBottomFade.x, guideBottomFade.y, gl_FragCoord.y);
          gl_FragColor = vec4(mix(outline, tint, core), alpha);
          #include <colorspace_fragment>
        }`,
    });
    const rails=[-1,1].map(sign=>{
      const geometry=new T.BufferGeometry();
      const count=(segments+1)*2,indices=[];
      const edges=new Float32Array(count),visibility=new Float32Array(count);
      for(let i=0;i<=segments;i++){
        edges[i*2]=-1;edges[i*2+1]=1;visibility[i*2]=visibility[i*2+1]=fade[i];
        if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
      }
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('guideTangent',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('guideSide',new T.BufferAttribute(edges,1));
      geometry.setAttribute('guideFade',new T.BufferAttribute(visibility,1));
      geometry.setIndex(indices);
      const line=new T.Mesh(geometry,material);line.name=sign<0?'左侧轨道':'右侧轨道';line.frustumCulled=false;line.renderOrder=3;root.add(line);
      line.onBeforeRender=renderer=>renderer.getSize(material.uniforms.viewport.value);
      return {line,sign};
    });
    // 两轨之间的箭头带：箭头沿航线向前流动，偏离航线时由青绿转琥珀再转红。
    const ribbonHalf=halfWidth*.56;
    const ribbonMaterial=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
      uniforms:{
        tint:{value:new T.Color(0x7ff0c8)},alertTint:{value:new T.Color(0xffb347)},dangerTint:{value:new T.Color(0xff5a4a)},
        opacity:{value:.9},flow:{value:0},alert:{value:0},spacing:{value:2},
        guideBottomFade:bottomFade,
      },
      vertexShader:`
        attribute float guideAlong, guideSide, guideFade;
        varying float along, lateral, routeFade;
        void main() {
          along = guideAlong; lateral = guideSide; routeFade = guideFade;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader:`
        uniform vec3 tint, alertTint, dangerTint;
        uniform float opacity, flow, alert, spacing;
        uniform vec2 guideBottomFade;
        varying float along, lateral, routeFade;
        void main() {
          // 尖端朝前：两侧越靠外，同一箭头越靠后，形成向前指的人字形。
          float phase = fract((along + abs(lateral) * spacing * .62 - flow) / spacing);
          float band = smoothstep(0.0, .10, phase) * (1.0 - smoothstep(.28, .42, phase));
          float edge = 1.0 - smoothstep(.72, 1.0, abs(lateral));
          float alpha = band * edge * routeFade * opacity;
          alpha *= smoothstep(guideBottomFade.x, guideBottomFade.y, gl_FragCoord.y);
          vec3 color = mix(tint, alertTint, smoothstep(0.0, .55, alert));
          color = mix(color, dangerTint, smoothstep(.55, 1.0, alert));
          gl_FragColor = vec4(color, alpha);
          #include <colorspace_fragment>
        }`,
    });
    const ribbonGeometry=new T.BufferGeometry();
    {
      const count=(segments+1)*2,indices=[],edges=new Float32Array(count),visibility=new Float32Array(count),along=new Float32Array(count);
      for(let i=0;i<=segments;i++){
        edges[i*2]=-1;edges[i*2+1]=1;visibility[i*2]=visibility[i*2+1]=fade[i];
        if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
      }
      ribbonGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
      ribbonGeometry.setAttribute('guideAlong',new T.BufferAttribute(along,1).setUsage(T.DynamicDrawUsage));
      ribbonGeometry.setAttribute('guideSide',new T.BufferAttribute(edges,1));
      ribbonGeometry.setAttribute('guideFade',new T.BufferAttribute(visibility,1));
      ribbonGeometry.setIndex(indices);
    }
    const ribbon=new T.Mesh(ribbonGeometry,ribbonMaterial);
    ribbon.name='航线箭头带';ribbon.frustumCulled=false;ribbon.renderOrder=3;root.add(ribbon);
    const center=new T.Vector3(),point=new T.Vector3(),railSide=new T.Vector3(),entryDirection=new T.Vector3();
    const entryStart=route.curve.getPointAt(0),entrySide=new T.Vector3(),worldUp=new T.Vector3(0,1,0);
    return {root,update(t,view,viewportHeight=0){
      const cockpit=view==='cockpit',planning=view==='plan',wide=planning||view==='overview';
      root.visible=Boolean(t&&t.state==='flying'&&(planning||!t.groundRoll&&t.guidanceReady!==false));
      if(!root.visible)return;
      // 只有规划视角可透过地面看线。上帝视角扩展引导范围，仍按机体和地景深度遮挡。
      material.depthTest=ribbonMaterial.depthTest=!planning;
      // 三维座舱直接用深度遮住双轨。仅二维仪表台需要在风挡下缘渐隐。
      material.uniforms.tint.value.set(cockpit ? cockpitTint : externalTint);
      material.uniforms.opacity.value = cockpit ? .96 : .86;
      if (cockpit && viewportHeight > 0) bottomFade.value.set(viewportHeight * .25, viewportHeight * .43);
      else bottomFade.value.set(-2, -1);
      const guidance=pathGuide(t),speedUnits=Math.max(.5,(t.speed||300)/3.6/(route.metersPerUnit||38));
      const entryRemaining=guidance.entry?guidance.nearest.distanceTo(entryStart):0;
      const preview=wide?T.MathUtils.clamp(Math.max(speedUnits*5,entryRemaining,t.gateDistance||0),18,120)
        :T.MathUtils.clamp(speedUnits*5,6,30);
      // 进场直段共用同一侧轴，逐段采样仅推进位置。
      if(guidance.entry){
        entryDirection.subVectors(entryStart,route.entryOrigin||guidance.nearest).normalize();
        entrySide.crossVectors(entryDirection,worldUp).normalize();
        if(entrySide.dot(frames[0])<0)entrySide.negate();
      }
      for(let i=0;i<=segments;i++){
        const distance=preview*i/segments;
        if(guidance.entry&&distance<entryRemaining){
          center.copy(guidance.nearest).addScaledVector(entryDirection,distance);
          tangent.copy(entryDirection);
          railSide.copy(entrySide);
        }else{
          const u=Math.min(1,guidance.u+(distance-entryRemaining)/route.length),index=u*frameCount,lo=Math.floor(index);
          route.curve.getPointAt(u,center);
          railSide.copy(frames[lo]).lerp(frames[Math.min(frameCount,lo+1)],index-lo);
          route.curve.getTangentAt(u,tangent).normalize();
          railSide.addScaledVector(tangent,-railSide.dot(tangent)).normalize();
        }
        for(const {line,sign} of rails){
          point.copy(center).addScaledVector(railSide,sign*halfWidth);
          for(let edge=0;edge<2;edge++){
            point.toArray(line.geometry.attributes.position.array,(i*2+edge)*3);
            tangent.toArray(line.geometry.attributes.guideTangent.array,(i*2+edge)*3);
          }
        }
        const along=ribbonGeometry.attributes.guideAlong.array;
        for(let edge=0;edge<2;edge++){
          point.copy(center).addScaledVector(railSide,(edge?1:-1)*ribbonHalf);
          point.toArray(ribbonGeometry.attributes.position.array,(i*2+edge)*3);
          along[i*2+edge]=distance;
        }
      }
      for(const {line} of rails){line.geometry.attributes.position.needsUpdate=true;line.geometry.attributes.guideTangent.needsUpdate=true;line.geometry.computeBoundingSphere();}
      ribbonGeometry.attributes.position.needsUpdate=true;
      ribbonGeometry.attributes.guideAlong.needsUpdate=true;
      ribbonGeometry.computeBoundingSphere();
      // 箭头间距和流速跟着空速走，偏离航线越远颜色越暖。
      const spacing=wide?Math.max(1.6,speedUnits*1.7,preview/15):T.MathUtils.clamp(speedUnits*1.7,1.6,7.5);
      ribbonMaterial.uniforms.spacing.value=spacing;
      ribbonMaterial.uniforms.flow.value=((t.time||0)*speedUnits*2.1)%spacing;
      ribbonMaterial.uniforms.alert.value=T.MathUtils.clamp(T.MathUtils.smoothstep(t.deviation||0,.9,3.6),0,1);
      ribbonMaterial.uniforms.opacity.value=cockpit?.85:.72;
    },dispose(){rails.forEach(({line})=>line.geometry.dispose());ribbonGeometry.dispose();material.dispose();ribbonMaterial.dispose();root.removeFromParent();}};
  }
  function createReplaySideView(frames=[],fallbackBounds=null){
    const drawn=frames.filter(frame=>frame.smokeActive&&frame.position?.isVector3);
    const points=(drawn.length>1?drawn:frames.filter(frame=>frame.position?.isVector3)).map(frame=>frame.position);
    const bounds=points.length?new T.Box3().setFromPoints(points):fallbackBounds?.clone()||new T.Box3(new T.Vector3(-30,3,-10),new T.Vector3(30,30,10));
    const center=bounds.getCenter(new T.Vector3());let xx=0,zz=0,xz=0;
    for(const point of points){const x=point.x-center.x,z=point.z-center.z;xx+=x*x;zz+=z*z;xz+=x*z;}
    if(!points.length){const span=bounds.getSize(new T.Vector3());xx=span.x*span.x;zz=span.z*span.z;}
    const angle=.5*Math.atan2(2*xz,xx-zz),side=new T.Vector3(-Math.sin(angle),0,Math.cos(angle));
    if(side.z<0)side.negate();
    return {bounds,side,frames};
  }
  function replaySideFrame(view,position,fov=43,aspect=16/9,verticalRoom=1,focus=null){
    const recent=focus&&view.frames.filter(frame=>frame.position&&frame.time<=focus.time&&frame.time>=focus.time-9);
    const bounds=recent?.length?new T.Box3().setFromPoints(recent.map(frame=>frame.position)):view.bounds.clone();if(position)bounds.expandByPoint(position);
    bounds.expandByScalar(.8);
    const at=bounds.getCenter(new T.Vector3());
    // 平面图案从正侧面看；水平盘旋略抬高机位，避免烟迹压成一条线。
    const fullSpan=view.bounds.getSize(new T.Vector3()),elevation=fullSpan.y<Math.max(fullSpan.x,fullSpan.z)*.2?.42:.12;
    const outward=view.side.clone().add(new T.Vector3(0,elevation,0)).normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),outward).normalize(),up=new T.Vector3().crossVectors(outward,right);
    const tan=Math.tan(fov*Math.PI/360),offset=new T.Vector3();let distance=12;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      offset.set(x,y,z).sub(at);const depth=offset.dot(outward);
      distance=Math.max(distance,depth+Math.abs(offset.dot(right))/(tan*Math.max(.25,aspect)*.82),depth+Math.abs(offset.dot(up))/(tan*Math.max(.25,verticalRoom)*.82));
    }
    if(focus&&position){
      // 飞机至少保留可辨认的屏幕尺寸，较早的整幅烟迹可以自然移出画面。
      const maximum=Math.max(6,(focus.radius||.3)*(focus.pixelHeight||720)/(tan*48));
      distance=Math.min(distance,maximum);
      offset.subVectors(at,position).clampLength(0,distance*.12);at.copy(position).add(offset);
    }
    return {at,eye:at.clone().addScaledVector(outward,distance)};
  }
  function attitudeReadout(t,lastBank=0){
    if(!t?.quaternion)return {pitch:0,bank:0};
    const direction=t.direction||new T.Vector3(0,0,-1).applyQuaternion(t.quaternion);
    const worldUp=new T.Vector3(0,1,0).applyQuaternion(t.quaternion.clone().invert());
    return {pitch:T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(direction.y,-1,1))),
      bank:Math.hypot(worldUp.x,worldUp.y)>.015?T.MathUtils.radToDeg(Math.atan2(-worldUp.x,worldUp.y)):lastBank};
  }
  // 绿色线框姿态环：固定机翼标记、随倾斜转动的地平线、俯仰短刻线和下弧坡度刻度。
  function drawAttitudeHUD(c,{cx,cy,radius:r,pitch,bank}){
    c.save();c.translate(cx,cy);c.strokeStyle='#59ef83';c.fillStyle='#75ffa0';c.lineWidth=Math.max(2,r*.032);
    c.lineCap='round';c.shadowColor='#183d28';c.shadowBlur=2;
    c.beginPath();c.arc(0,0,r*.65,0,Math.PI*2);c.stroke();
    c.save();c.beginPath();c.arc(0,0,r*.64,0,Math.PI*2);c.clip();
    c.rotate(-bank*Math.PI/180);const shift=T.MathUtils.clamp(pitch,-90,90)*r*.018;
    c.translate(0,shift);
    c.beginPath();c.moveTo(-r*.59,0);c.lineTo(r*.59,0);c.stroke();
    c.font=(r*.15)+'px monospace';c.textAlign='center';
    for(let angle=-60;angle<=60;angle+=10){
      if(!angle)continue;const y=-angle*r*.018,w=r*(Math.abs(angle)%20===0?.32:.22);
      c.setLineDash(angle<0?[r*.05,r*.04]:[]);c.beginPath();c.moveTo(-w,y);c.lineTo(w,y);c.stroke();
      c.setLineDash([]);c.fillText(String(Math.abs(angle)),w+r*.13,y+r*.045);
    }
    c.restore();
    c.beginPath();c.moveTo(-r*.48,0);c.lineTo(-r*.16,0);c.lineTo(-r*.10,r*.07);c.moveTo(r*.48,0);c.lineTo(r*.16,0);c.lineTo(r*.10,r*.07);
    c.moveTo(0,-r*.065);c.lineTo(0,r*.065);c.stroke();
    c.globalAlpha=.82;c.beginPath();c.arc(0,0,r*.91,0,Math.PI);c.stroke();
    for(let a=-60;a<=60;a+=15){const angle=(90+a)*Math.PI/180,len=a%30===0?.11:.06;
      c.beginPath();c.moveTo(Math.cos(angle)*r*.92,Math.sin(angle)*r*.92);c.lineTo(Math.cos(angle)*r*(.92-len),Math.sin(angle)*r*(.92-len));c.stroke();}
    const pointer=(90+T.MathUtils.clamp(bank,-75,75))*Math.PI/180,px=Math.cos(pointer)*r*.99,py=Math.sin(pointer)*r*.99;
    c.save();c.translate(px,py);c.rotate(pointer-Math.PI/2);c.beginPath();c.moveTo(0,-r*.05);c.lineTo(-r*.035,r*.025);c.lineTo(r*.035,r*.025);c.closePath();c.stroke();c.restore();
    c.font=(r*.15)+'px monospace';c.textAlign='center';c.fillText((pitch>=0?'+':'')+Math.round(pitch)+'°',0,r*1.23);
    c.restore();
  }
  function smokeColor(value,fallback=0xe5f0f2){
    return new T.Color(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback);
  }
  function rearFrame(position,orientation,factor,power=0,rush=0,kick=0,pull=0){
    const forward=new T.Vector3(0,0,-1).applyQuaternion(orientation),up=new T.Vector3(0,1,0).applyQuaternion(orientation),right=new T.Vector3(1,0,0).applyQuaternion(orientation);
    // 高速巡航与加力各有一段距离。点火冲击叠加在当前机位上再回弹。
    const setback=power*2.46+rush*.88+kick*2.48+Math.abs(pull)*.28;
    return {eye:position.clone().addScaledVector(forward,-(4.15+setback)*factor)
      .addScaledVector(up,(1.32+power*.11-kick*.31-pull*.35)*factor),
      at:position.clone().addScaledVector(forward,(.40+rush*.24)*factor).addScaledVector(up,.11*factor),forward,up,right,setback};
  }
  function controlInputs(input){
    const clamp=T.MathUtils.clamp;
    return {pitch:clamp(input?.pitch||0,-1,1),roll:clamp((input?.roll||0)+(input?.yaw||0)*.7,-1,1),yaw:clamp((input?.yaw||0)+(input?.rudder||0),-1,1)};
  }
  function moveControls(surfaces,input,dt,instant=false){
    const damp=instant?1:1-Math.exp(-13*Math.max(0,dt));
    for(const {object,axis,input:channel,factor} of surfaces){
      const amount=T.MathUtils.clamp(input?.[channel]||0,-1,1);
      object.rotation[axis]+=(amount*factor-object.rotation[axis])*damp;
    }
  }
  // 只在首次放伞时创建伞衣和伞绳，两者共用尾锥锚点。时间来自飞行记录，倒放可恢复。
  function createDragChute(raw) {
    const root = new T.Group();
    root.position.copy(raw.userData.chuteAnchor);
    raw.add(root);
    const points = [], colors = [], lines = [];
    const orange = new T.Color(0xf56026), white = new T.Color(0xfff4de);
    const sections = 16, steps = 6;
    // 伞顶保留排气孔，沿伞瓣缝线收边。尺寸、配色与充气行程是游戏画面近似。
    function vertex(i, j) {
      const angle = i * Math.PI / sections, arc = j / steps * 1.43;
      const r = Math.cos(arc) * (i % 2 ? 1.14 : 1.08);
      return [r * Math.cos(angle), r * Math.sin(angle) + .48, 3.85 + .84 * Math.sin(arc)];
    }
    for (let i = 0; i < sections * 2; i++) {
      if (!(i % 2)) lines.push(0, 0, 0, ...vertex(i, 0));
      const color = i % 8 < 4 ? orange : white;
      for (let j = 0; j < steps; j++) {
        const a = vertex(i, j), b = vertex(i + 1, j);
        const c = vertex(i + 1, j + 1), d = vertex(i, j + 1);
        points.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
      }
    }
    const fabric = new T.BufferGeometry();
    fabric.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    fabric.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    fabric.computeVertexNormals();
    const canopy = new T.Mesh(fabric, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    const ropes = new T.BufferGeometry();
    ropes.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
    const cords = new T.LineSegments(ropes, new T.LineBasicMaterial({ color: 0xe2ded3 }));
    canopy.userData.ownMaterial = cords.userData.ownMaterial = true;
    root.add(canopy, cords);
    return t => {
      root.visible = t.chuteAt != null && t.groundRoll && !t.afloat && t.speed > 0;
      if (!root.visible) return;
      const age = Math.max(0, t.time - t.chuteAt);
      const line = T.MathUtils.smoothstep(age, 0, .32);
      const fill = T.MathUtils.smoothstep(age, .17, .66) * T.MathUtils.smoothstep(t.speed, 0, 75);
      const swell = fill * (1 + .022 * Math.sin(age * 13));
      root.scale.set(.09 * line + .91 * swell, .09 * line + .91 * fill, line);
      root.rotation.y = .034 * Math.sin(age * 4.3) * fill;
    };
  }
  function followAttitude(current,target,dt,snap=false,response=4.2){
    // 四元数沿最短弧连续跟随，不按世界地平线重建姿态。
    return snap?current.copy(target):current.slerp(target,1-Math.exp(-Math.max(0,dt)*response)).normalize();
  }
  const wingHumidity = { clear: .56, sunset: .64, overcast: .86, fog: .97 };

  function wingLoad(t) {
    // 只取机体向上的载荷。纵向加速产生的 G 值不会直接触发凝结。
    return T.MathUtils.smoothstep(t.bodyG?.y ?? t.normalG ?? t.signedG ?? 1, 1.25, 3.9);
  }

  function condensation(t, weather = 'clear') {
    if (t?.state !== 'flying' || t.groundRoll) return 0;
    const airspeed = T.MathUtils.smoothstep(t.speed || 0, 385, 830);
    const humid = T.MathUtils.smoothstep(wingHumidity[weather] ?? wingHumidity.clear, .48, .96);
    return airspeed * wingLoad(t) * (.076 + .224 * humid);
  }

  function createWingVapor(raw, freeFlight = false) {
    const guides = raw.userData.wingFlow || [];
    const tips = raw.userData.wingTips || [];
    if (!guides.length && !tips.length) return null;
    const positions = [], uv = [], profiles = [], indices = [];
    const slices = 18;

    function connectRow(first, row, slice) {
      if (!row || !slice) return;
      const a = first + (row - 1) * (slices + 1) + slice - 1;
      const b = a + slices + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    for (const side of [-1, 1]) {
      // 以原有翼面采样点围出一层薄雾，覆盖不同机型的翼型和后掠角。
      const lanes = guides.filter(points => Math.sign(points[0].x) === side)
        .sort((a, b) => Math.abs(a[0].x) - Math.abs(b[0].x));
      if (lanes.length < 2) continue;
      const first = positions.length / 3;
      lanes.forEach((points, row) => {
        const curve = new T.CatmullRomCurve3(points);
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          const center = curve.getPoint(u);
          positions.push(center.x, center.y + u * u * .025, center.z);
          uv.push(u, row * 2 / (lanes.length - 1) - 1);
          profiles.push(side, 0, 0);
          connectRow(first, row, i);
        }
      });
    }
    for (const tip of tips) {
      const side = Math.sign(tip.x);
      const scale = T.MathUtils.clamp(Math.abs(tip.x) / 1.7, .52, 1.45);
      const first = positions.length / 3;
      // 每侧翼尖只留一条短尾涡。沿流向略微外弯，再逐渐扩散。
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          positions.push(tip.x + side * u * u * .133 * scale, tip.y + (.016 - u * u * .052) * scale,
            tip.z + (.023 + u * 1.55) * scale);
          uv.push(u, row * 2 - 1);
          profiles.push(side, 1, scale);
          connectRow(first, row, i);
        }
      }
    }
    if (!indices.length) return null;

    // 雾锥与外扩的薄波面共用翼雾网格。平飞不提交这两段索引。
    const wingCount = indices.length;
    let coneCount = wingCount;
    if (freeFlight && tips.length) {
      const span = Math.abs(tips[0].x);
      const height = span * raw.scale.x / raw.scale.y;
      const tail = raw.parent?.userData.tailZ;
      const depth = Math.min(span * raw.scale.x / raw.scale.z, tail ? tail * .85 / raw.scale.z : span);
      const segments = window.AirshowQuality?.settings.detail ? 48 : 28;
      for (const layer of [2, 3]) {
        const first = positions.length / 3;
        for (let i = 0; i <= segments; i++) {
          const angle = 2 * Math.PI * i / segments;
          for (const u of [0, 1]) {
            const radius = layer === 2 ? .13 + u * 1.49 : .79 + u * .42;
            const z = layer === 2 ? -.82 + u * 1.99 : .34 + u * .34;
            positions.push(Math.cos(angle) * radius * span, Math.sin(angle) * radius * height, z * depth);
            uv.push(u, i / segments);
            profiles.push(0, layer, depth);
          }
          const n = first + i * 2;
          if (i) indices.push(n-2, n-1, n, n-1, n+1, n);
        }
        if (layer === 2) coneCount = indices.length;
      }
    }

    const fullCount = indices.length;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('profile', new T.Float32BufferAttribute(profiles, 3));
    geometry.setIndex(indices);
    geometry.setDrawRange(0, wingCount);
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += .25;
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
      uniforms: { strength: { value: new T.Vector2() }, motion: { value: new T.Vector2() }, compression: { value: 0 }, wave: { value: 0 } },
      // 翼尖尾涡在视空间朝镜头展开，单层软边随观察角度保持均匀。
      vertexShader: `
        attribute vec3 profile;
        uniform vec2 motion;
        uniform float compression, wave;
        varying vec2 mistUV, filament;

        void main() {
          mistUV = uv;
          filament = profile.xy;
          float u = uv.x;
          vec3 center = position;
          if (profile.y > 2.5) {
            center.xy *= .86 + wave * 5.4;
            center.z += profile.z * (wave * 2.6 - .15);
          } else if (profile.y > 1.5) {
            center.xy *= .74 + compression * .23 + wave * .64;
            center.z += profile.z * (wave * 1.42 - .1);
          } else if (profile.y > .5) {
            float twist = u * 9.4 - motion.y * 1.6 + profile.x * .8;
            float drift = u * u * .033 * profile.z;
            center.xy += vec2(profile.x * sin(twist), cos(twist)) * drift;
          }
          vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
          if (profile.y > .5 && profile.y < 1.5) {
            vec3 tangent = normalize(mat3(modelViewMatrix) * vec3(0.0, 0.0, 1.0));
            vec3 normal = cross(tangent, -mvPosition.xyz);
            vec3 across = length(normal) > .0001 ? normalize(normal) : vec3(1.0, 0.0, 0.0);
            float spread = mix(.026, .118, u) * mix(.73, 1.0, motion.x) * profile.z;
            mvPosition.xyz += across * uv.y * spread * length(modelViewMatrix[0].xyz);
          }
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec2 strength, motion;
        uniform float compression, wave;
        varying vec2 mistUV, filament;

        float scatter(vec2 point) {
          vec3 p = fract(vec3(point.xyx) * .1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        float mist(vec2 point) {
          vec2 cell = floor(point), f = fract(point);
          vec2 w = f * f * (3.0 - 2.0 * f);
          return mix(mix(scatter(cell), scatter(cell + vec2(1.0, 0.0)), w.x),
            mix(scatter(cell + vec2(0.0, 1.0)), scatter(cell + 1.0), w.x), w.y);
        }

        void main() {
          float u = mistUV.x, span = mistUV.y;
          float phase = motion.y + filament.x * 14.3;
          if (filament.y > 1.5) {
            // 沿圆周取样，接缝连续。用波面进度带动雾丝，垂直爬升也会流动。
            vec2 radial = vec2(cos(span * 6.283185), sin(span * 6.283185));
            float grain = mist(radial * 5.3 + vec2(wave * 2.1, -wave));
            float alpha;
            if (filament.y > 2.5) {
              // 先行波缘薄而透明，后方的水汽带比前缘更宽、更碎。
              float front = u - .65 + (grain - .5) * .12;
              float lip = 1. - smoothstep(.0, .09, abs(front));
              float trail = 1. - smoothstep(.0, .31, abs(front + .24));
              float pulse = smoothstep(.0, .065, wave) * (1. - smoothstep(.11, .61, wave));
              alpha = pulse * (.27 + grain * .73) * (.39 * lip + .21 * trail);
            } else {
              vec2 eddy = radial * (1.5 + u * 9. - wave * 2.4) + vec2(-wave, wave * 1.7);
              float veil = mist(eddy + grain);
              float strands = mist(eddy * 2.6 + veil * 1.6);
              float knot = .25 * grain + .45 * veil + .30 * strands;
              float edge = u - .75 + (knot - .5) * .32;
              float body = smoothstep(.09, .65, u) * (1. - smoothstep(-.06, .19, edge));
              float curl = 1. - smoothstep(.0, .13, abs(edge + .085));
              float broken = smoothstep(.05 + wave * .53, .75, knot);
              alpha = compression * (.19 + .81 * broken) * (.69 * body + .23 * curl)
                * (1. - smoothstep(.89, 1., u));
            }
            gl_FragColor = vec4(mix(vec3(.55,.69,.82),vec3(.99,1.,1.),.55*grain+.4+.14*radial.y),alpha);
            #include <colorspace_fragment>
            return;
          }
          float cloud = mist(vec2(u * 5.3 - phase, span * 2.6 + 1.8));
          float wisps = mist(vec2(u * 11.0 - phase * 1.38, span * 6.5 - 2.1));
          float density = smoothstep(.13, .79, cloud * .72 + wisps * .28);
          float edge = abs(span + (cloud - .5) * .20 * u);
          float alpha;
          if (filament.y > .5) {
            float end = mix(.43, 1.0, motion.x) - .10 * (1.0 - cloud);
            float tail = smoothstep(.0, .12, u) * (1.0 - smoothstep(end * .31, end, u));
            alpha = strength.y * tail * (1.0 - smoothstep(.02, .97, edge)) * (.24 + .76 * density);
          } else {
            float start = .035 + .09 * edge + .10 * (1.0 - cloud);
            float end = mix(.62, 1.0, motion.x) - .16 * edge;
            float sheet = smoothstep(start, start + .23, u) * (1.0 - smoothstep(end - .31, end, u));
            alpha = strength.x * sheet * (1.0 - smoothstep(.29, .99, edge)) * (.20 + .80 * density);
          }
          gl_FragColor = vec4(mix(vec3(.67, .77, .84), vec3(.86, .91, .95), density * .54), alpha);
          #include <colorspace_fragment>
        }
      `
    });
    const root = new T.Mesh(geometry, material);
    root.name = '翼面薄雾与翼尖尾涡';
    root.userData.ownMaterial = true;
    root.visible = false;
    raw.add(root);

    let strength = 0, airflow = 0;
    return {
      root, get strength() { return strength; }, get airflow() { return airflow; },
      update(t, weather, dt, paused, reduced = false) {
        const airborne = t?.state === 'flying' && !t.groundRoll;
        const rush = T.MathUtils.smoothstep(t?.speed || 0, 320, 870);
        const humid = T.MathUtils.smoothstep(wingHumidity[weather] ?? wingHumidity.clear, .48, .96);
        const flow = airborne ? rush * (.024 + .030 * humid + wingLoad(t) * (.14 + .094 * humid)) : 0;
        const load = !reduced && airborne ? Math.max(0, t.freeFX?.pull || 0) : 0;
        const turnMist = freeFlight && airborne && !reduced ? rush * T.MathUtils.smoothstep(Math.abs(t.turnRate || 0), .15, .62) : 0;
        const vapor = condensation(t, weather) + load * rush * .19 + turnMist * .11;
        const elapsed = Math.max(0, dt);
        // 加速时凝结渐显，收油减速时较快散去，触地后立即清干净。
        strength = airborne ? (paused ? vapor : T.MathUtils.damp(strength, vapor, vapor > strength ? 4.2 : 8.5, elapsed)) : 0;
        airflow = airborne ? (paused ? flow : T.MathUtils.damp(airflow, flow, flow > airflow ? 4.5 : 8, elapsed)) : 0;
        const cloud = freeFlight && !reduced && airborne ? t.freeFX?.cloud || 0 : 0;
        const wave = cloud > .004 ? t.freeFX.wave || 0 : 0;
        material.uniforms.strength.value.set(airflow + cloud * .16, strength + cloud * .55);
        material.uniforms.motion.value.set(rush, reduced ? 0 : (t?.groundDistance ?? (t?.time || 0) * 140) * .009);
        material.uniforms.compression.value = cloud;
        material.uniforms.wave.value = wave;
        if (freeFlight) geometry.setDrawRange(0, cloud <= .004 ? wingCount : wave > 0 && wave < .61 ? fullCount : coneCount);
        root.visible = airflow > .004 || strength > .004 || cloud > .004;
      }
    };
  }
  window.AirshowFlightVisuals={chaseTarget,updateCameraSpeed,followAttitude,condensation,createWingVapor,createDragChute,controlInputs,moveControls,attitudeReadout,drawAttitudeHUD,smokeColor,rearFrame,createRouteGuidance,createReplaySideView,replaySideFrame};
})();
