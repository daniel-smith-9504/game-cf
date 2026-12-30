(() => {
  const trailCount = 36;

  function createSpeedTrails(T, flow, texel) {
    const points = [], tracks = [], indices = [];
    for (let i = 0; i < trailCount; i++) {
      const angle = i * 2.39996323 + .38;
      const phase = (i * .75487767 + .12) % 1;
      const layer = i % 2;
      const base = i * 4;
      points.push(-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0);
      for (let corner = 0; corner < 4; corner++) tracks.push(Math.cos(angle), Math.sin(angle), phase, layer);
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute('track', new T.Float32BufferAttribute(tracks, 4));
    geometry.setIndex(indices);
    const material = new T.ShaderMaterial({
      uniforms: { flow, texel }, transparent: true, depthTest: false, depthWrite: false,
      side: T.DoubleSide, toneMapped: false,
      vertexShader: `
        attribute vec4 track;
        uniform vec4 flow;
        uniform vec2 texel;
        varying vec2 shape, screenPoint;
        varying float strength, layer;
        void main() {
          float aspect = texel.y / texel.x;
          vec2 aspectScale = vec2(1.0 / aspect, 1.0);
          vec2 eye = flow.xy * 2.0 - 1.0;
          vec2 axis = track.xy * aspectScale;
          vec2 margins = (1.0 - sign(axis) * eye) / max(abs(axis), vec2(.0001));
          float distance = min(margins.x, margins.y);
          layer = track.w;
          float life = fract(flow.z * (.76 + track.z * .46 + layer * .30) + track.z);
          float head = distance * mix(.48, 1.19, life * (.66 + .34 * life));
          float punch = smoothstep(.86, 1.0, flow.w);
          float reach = head * (mix(.065, .235, flow.w) + .14 * punch) * mix(.56, 1.0, layer) * (.76 + .46 * track.z);
          float width = max(.0018, (1.65 + flow.w * 1.9) * texel.y) * mix(.72, 1.0, layer);
          vec2 across = vec2(-track.y, track.x) * aspectScale;
          screenPoint = eye + axis * (head - (1.0 - position.y) * reach) + across * position.x * width;
          shape = position.xy;
          strength = flow.w * (1.0 + punch * .44) * smoothstep(.05,.27,life) * (1.0 - smoothstep(.76,1.0,life));
          gl_Position = vec4(screenPoint, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 shape, screenPoint;
        varying float strength, layer;
        void main() {
          float head = smoothstep(.06,.82,shape.y);
          float taper = mix(.47,1.0,head);
          float soft = 1.0 - smoothstep(.19,1.0,abs(shape.x) / taper);
          float core = 1.0 - smoothstep(.05,.44,abs(shape.x) / taper);
          float outside = smoothstep(.40,.79,length(screenPoint * vec2(1.0,.86)));
          float alpha = outside * strength * head * (1.0-smoothstep(.91,1.0,shape.y))
            * mix(.37,.66,layer) * (.48*soft + .52*core);
          vec3 color = mix(vec3(.26,.46,.62), vec3(.75,.87,.94),layer);
          gl_FragColor = vec4(color,alpha);
          #include <colorspace_fragment>
        }
      `
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.name = '飞行速度线';
    mesh.frustumCulled = false;
    mesh.renderOrder = 900;
    mesh.visible = false;
    return mesh;
  }

  window.createAirshowEffects = function createAirshowEffects(T, renderer) {
    const target = new T.WebGLRenderTarget(1, 1, {
      depthBuffer: true, stencilBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter
    });
    // 后期把场景画进离屏缓冲后，渲染器的 constructor 抗锯齿不再生效；
    // 给离屏缓冲开多重采样，移动中的海岸线和机翼边缘才不会持续抖动。
    function setSampling(tier, mobile) {
      const samples = renderer.capabilities?.isWebGL2 ? (tier === 'high' && !mobile ? 4 : 2) : 0;
      if (target.samples === samples) return;
      target.samples = samples;
      target.dispose();
    }
    const heatAvailable = Boolean(renderer.capabilities?.isWebGL2 || renderer.extensions?.has('WEBGL_depth_texture'));
    if (heatAvailable) target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
    const output = new T.Scene();
    const flatCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    flatCamera.position.z = 1;
    const motion = new T.Vector3();
    const desiredMotion = new T.Vector3();
    const uniforms = {
      source: { value: target.texture }, motion: { value: motion }, radial: { value: 0 },
      impairment: { value: new T.Vector4() }, texel: { value: new T.Vector2(1, 1) },
      flow: { value: new T.Vector4() }, sceneDepth: { value: target.depthTexture },
      heatBounds: { value: new T.Vector4() }, heatFrom: { value: [new T.Vector4(), new T.Vector4()] },
      heatTo: { value: [new T.Vector4(), new T.Vector4()] }, heatGain: { value: new T.Vector2() }, heatClock: { value: 0 },
      heatNearDepth: { value: new T.Vector2(1, 1) },
      foregroundDepth: { value: 0 }, grade: { value: new T.Vector3() }, retro: { value: 0 },
    };
    const speedTrails = createSpeedTrails(T, uniforms.flow, uniforms.texel);
    const material = new T.ShaderMaterial({
      uniforms, depthWrite: false, depthTest: false,
      defines: heatAvailable ? { EXHAUST_HEAT: 1 } : {},
      vertexShader: `
        varying vec2 uvScreen;
        void main() {
          uvScreen = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D source;
        uniform vec3 motion, grade;
        uniform float radial, foregroundDepth, retro;
        uniform vec4 impairment;
        uniform vec2 texel;
        uniform vec4 flow;
        varying vec2 uvScreen;

        #ifdef EXHAUST_HEAT
          uniform sampler2D sceneDepth;
          uniform vec4 heatBounds, heatFrom[2], heatTo[2];
          uniform vec2 heatGain, heatNearDepth;
          uniform float heatClock;

          float heatNoise(vec2 point) {
            vec2 cell = floor(point);
            vec2 blend = fract(point);
            blend = blend * blend * (3.0 - 2.0 * blend);
            vec4 corners = fract(sin(vec4(dot(cell, vec2(127.1, 311.7)),
              dot(cell + vec2(1.0, 0.0), vec2(127.1, 311.7)),
              dot(cell + vec2(0.0, 1.0), vec2(127.1, 311.7)),
              dot(cell + vec2(1.0), vec2(127.1, 311.7)))) * 43758.5453);
            return mix(mix(corners.x, corners.y, blend.x), mix(corners.z, corners.w, blend.x), blend.y);
          }

          vec2 heatOffset(vec4 origin, vec4 exitPoint, float nearDepth, float power, float seed,
              vec2 metric, float backgroundDepth, out float depthLimit) {
            depthLimit = 1.0;
            if (power < .001) return vec2(0.0);
            vec2 axis = (exitPoint.xy - origin.xy) * metric;
            vec2 offset = (uvScreen - origin.xy) * metric;
            float axisLength2 = dot(axis, axis);
            float along = dot(offset, axis) / max(.000001, axisLength2);
            float stepAlong = clamp(along, 0.0, 1.0);
            vec2 local = offset - axis * stepAlong;
            float radius = mix(origin.w, exitPoint.w, stepAlong);
            float depthSoftness = max(.000045, (origin.z - nearDepth) * .27);
            float wakeDepth = mix(origin.z, exitPoint.z, stepAlong) - depthSoftness * .45;
            float wake = 1.0 - smoothstep(.30, 1.0, length(local) / radius);
            if (axisLength2 > origin.w * origin.w * .65) wake *= smoothstep(-.16,.17,along) * (1.0-smoothstep(.62,1.14,along));
            wake *= smoothstep(wakeDepth, wakeDepth + depthSoftness, backgroundDepth);
            // 喷口外沿和刚排出的热空气使用独立的近场罩，允许喷口周围发生折射。
            float fromNozzle = length(offset) / origin.w;
            float nozzle = (1.0 - smoothstep(.83,1.68,fromNozzle))
              * mix(.63,1.0,smoothstep(.28,.93,fromNozzle));
            nozzle *= smoothstep(nearDepth, nearDepth + depthSoftness, backgroundDepth);
            float envelope = max(wake * .86, nozzle * 1.36) * power;
            if (envelope < .005) return vec2(0.0);
            depthLimit = nozzle > .023 ? nearDepth : wakeDepth;
            // 多尺度涡团沿尾流输运，固定发动机种子保证暂停和跳播时能复现。
            vec2 direction = axisLength2 > .000001 ? axis / sqrt(axisLength2) : vec2(0.0, -1.0);
            vec2 across = vec2(-direction.y, direction.x);
            vec2 plume = vec2(dot(offset, across), dot(offset, direction)) / max(.0001, origin.w);
            float time = heatClock * 4.1;
            vec2 drift = vec2(heatNoise(plume * .42 + vec2(seed, time * .17)),
              heatNoise(plume.yx * .38 + vec2(time * .13, seed + 19.7))) - .5;
            vec2 flow = plume * vec2(2.3, 1.35) + drift * 1.35 + vec2(seed * 2.71, -time);
            vec2 broad = vec2(heatNoise(flow), heatNoise(flow * 1.21 + vec2(12.8, 7.1))) - .5;
            vec2 fine = vec2(heatNoise(flow * 2.61 + broad * 1.8 + vec2(-time * .31, 8.3)),
              heatNoise(flow.yx * 3.17 + broad.yx * 1.6 + vec2(27.4, time * .23))) - .5;
            vec2 air = broad * 1.45 + fine * .65;
            envelope *= .68 + .64 * heatNoise(flow * .57 + vec2(5.3, seed));
            return air * envelope * min(.014, max(origin.w, radius) * .35) / metric * vec2(1.0, .80);
          }
        #endif

        void main() {
          vec2 center = uvScreen - 0.5;
          float aspect = texel.y / texel.x;
          float edge = smoothstep(0.15, 0.74, length(center * vec2(1.0, 0.86)) * 1.20);
          vec2 shadeUV = uvScreen;
          #ifdef EXHAUST_HEAT
            if (uvScreen.x > heatBounds.x && uvScreen.y > heatBounds.y && uvScreen.x < heatBounds.z && uvScreen.y < heatBounds.w) {
              vec2 metric = vec2(texel.y / texel.x, 1.0);
              float background = texture2D(sceneDepth, uvScreen).x;
              float firstDepth, secondDepth;
              vec2 first = heatOffset(heatFrom[0],heatTo[0],heatNearDepth.x,heatGain.x,3.17,metric,background,firstDepth);
              vec2 second = heatOffset(heatFrom[1],heatTo[1],heatNearDepth.y,heatGain.y,41.83,metric,background,secondDepth);
              vec2 distortion = clamp(first + second, -.014, .014);
              if (dot(distortion, distortion) > .00000001) {
                vec2 shifted = clamp(uvScreen + distortion, 0.0, 1.0);
                if (texture2D(sceneDepth, shifted).x >= min(firstDepth, secondDepth)) shadeUV = shifted;
              }
            }
          #endif
          // 横滚产生沿画面切线的拖影，掠地加速产生沿飞行方向的径向拖影。
          vec2 roll = vec2(-center.y / aspect, center.x * aspect) * motion.z;
          vec2 sweep = (motion.xy + roll) * (0.15 + 0.85 * edge) + (uvScreen - flow.xy) * radial * edge;
          #ifdef EXHAUST_HEAT
            if (foregroundDepth > 0.0 && dot(sweep, sweep) > 0.00000025) {
              float depth = texture2D(sceneDepth, uvScreen).x;
              sweep *= mix(.07, 1.0, smoothstep(foregroundDepth - .0004, foregroundDepth + .0016, depth));
            }
          #endif
          vec3 color = texture2D(source, shadeUV).rgb;
          if (dot(sweep, sweep) > 0.00000025) {
            color *= 0.46;
            color += texture2D(source, clamp(shadeUV - sweep * 0.39, 0.0, 1.0)).rgb * 0.20;
            color += texture2D(source, clamp(shadeUV + sweep * 0.39, 0.0, 1.0)).rgb * 0.17;
            color += texture2D(source, clamp(shadeUV - sweep * 0.78, 0.0, 1.0)).rgb * 0.11;
            color += texture2D(source, clamp(shadeUV + sweep * 0.78, 0.0, 1.0)).rgb * 0.06;
          }
          // 调色保留深色机身的细节，清晰度与暗角按视角调整。
          const vec3 luma = vec3(.2126, .7152, .0722);
          float luminance = dot(color, luma);
          vec3 shadows = vec3(.87, .96, 1.035);
          vec3 highlights = vec3(1.085, 1.032, .96);
          vec3 colorBalance = mix(shadows, highlights, smoothstep(.045, .53, luminance));
          color = max(vec3(0.0), mix(vec3(luminance), color, grade.x)) * mix(vec3(1.0), colorBalance, grade.y);
          color *= 1.0 - grade.z * edge;
          if (retro > 0.0) {
            // 让云边、座舱盖和机翼反光向邻近像素略微溢光，暗处保留机体涂装。
            vec2 radius = texel * 2.4;
            vec3 halo = max(texture2D(source, shadeUV + radius).rgb - .57, 0.0)
                      + max(texture2D(source, shadeUV - radius).rgb - .57, 0.0)
                      + max(texture2D(source, shadeUV + vec2(radius.x, -radius.y)).rgb - .57, 0.0)
                      + max(texture2D(source, shadeUV + vec2(-radius.x, radius.y)).rgb - .57, 0.0);
            color += halo * .085;
          }
          // 生理视野独立于设置中的普通动态模糊。
          if (impairment.w > 0.0) {
            vec2 blur = texel * (1.0 + impairment.w * 4.0);
            vec3 defocused = (texture2D(source, uvScreen + vec2(blur.x, 0.0)).rgb
              + texture2D(source, uvScreen - vec2(blur.x, 0.0)).rgb
              + texture2D(source, uvScreen + vec2(0.0, blur.y)).rgb
              + texture2D(source, uvScreen - vec2(0.0, blur.y)).rgb) * 0.25;
            color = mix(color, defocused, impairment.w * 0.82);
          }
          color = mix(color, vec3(dot(color, luma)), impairment.x * .82);
          // 正过载先压暗最外圈，再随持续暴露向中央收缩；短促机动仍能看清中心。
          float fatigue = clamp(max(impairment.x * .70, impairment.y), 0.0, 1.0);
          float visionRadius = length(center * 2.0);
          float clearRadius = mix(1.02, .14, fatigue);
          float tunnel = smoothstep(clearRadius, clearRadius + .42, visionRadius);
          color *= 1.0 - tunnel * min(.995, fatigue * 1.34);
          color *= 1.0 - smoothstep(.72, 1.0, impairment.y) * .84;
          color = mix(color, color * vec3(1.0, .12, .08) + vec3(.23, 0.0, 0.0), impairment.z * (.35 + .45 * edge));
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const screen = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    screen.frustumCulled = false;
    output.add(screen);
    const orientation = new T.Quaternion();
    const turn = new T.Quaternion();
    const aim = new T.Vector3();
    const size = new T.Vector2();
    let previousCamera = null;
    let blurEnabled = true;

    function updateHeat(sources, time) {
      const bounds = uniforms.heatBounds.value.set(1, 1, 0, 0);
      const gains = uniforms.heatGain.value.set(0, 0);
      if (!heatAvailable || !sources) return;
      const aspect = size.x / size.y;
      uniforms.heatClock.value = time || 0;
      sources.forEach(({ from, to, gain, nearDepth }, index) => {
        if (!gain) return;
        uniforms.heatFrom.value[index].copy(from);
        uniforms.heatTo.value[index].copy(to);
        uniforms.heatNearDepth.value.setComponent(index, nearDepth);
        gains.setComponent(index, gain);
        const padding = Math.max(from.w * 1.68, to.w);
        bounds.x = Math.min(bounds.x, from.x - padding / aspect, to.x - padding / aspect);
        bounds.y = Math.min(bounds.y, from.y - padding, to.y - padding);
        bounds.z = Math.max(bounds.z, from.x + padding / aspect, to.x + padding / aspect);
        bounds.w = Math.max(bounds.w, from.y + padding, to.y + padding);
      });
    }

    function updateFlightFlow(telemetry, paused, cameraCut, speedCue, view, path, density = trailCount) {
      speedTrails.visible = false;
      uniforms.radial.value = 0;
      const flow = uniforms.flow.value;
      flow.w = 0;
      if (!blurEnabled || paused || cameraCut || (view !== 'follow' && view !== 'cockpit') ||
          telemetry?.state !== 'flying' || !speedCue) return;
      const speed = telemetry.speed || 0;
      const moving = T.MathUtils.smoothstep(speed, 130, 390);
      const near = 1 - T.MathUtils.smoothstep(telemetry.altitude || 0, 58, 490);
      const travel = Math.max(speedCue.rush * .66, T.MathUtils.smoothstep(speed, 178, 930)) * moving;
      // 追尾视角只加强画面边缘的掠光，中心的机体与准星保持清晰。
      const punch = view === 'follow' && !telemetry.groundRoll ? Math.min(1, speedCue.boost + speedCue.impulse) * moving : 0;
      // 座舱看不到机身上的雾锥，破音速时让边缘气流短暂掠过，保持仪表和准星稳定。
      const pressure = view === 'cockpit' ? telemetry.freeFX?.cloud || 0 : 0;
      const intensity = Math.min(1, travel * (.53 + near * .33 + speedCue.boost * .22) + speedCue.impulse * .26 + punch * .45)
        * (telemetry.groundRoll ? .28 : view === 'cockpit' ? .62 + .36 * pressure : 1);
      // 稳定加力随真实空速展开，低速滑跑只给轻微反馈。相位随飞过距离推进并可回放。
      const strength = speedCue.boost * travel * (.018 + speedCue.acceleration * .008) + speedCue.impulse * .026;
      uniforms.radial.value = Math.min(.052 + punch * .018, travel * travel * (.009 + near * .019) + strength + punch * .022)
        * (telemetry.groundRoll ? .28 : view === 'cockpit' ? .43 + .45 * pressure : 1);
      flow.set(path?.visible ? T.MathUtils.clamp(path.x, .25, .75) : .5,
        path?.visible ? T.MathUtils.clamp(1 - path.y, .28, .72) : .5,
        (telemetry.groundDistance || 0) / 207 + (telemetry.time || 0) * .33, intensity);
      if (intensity < .022) return;
      uniforms.texel.value.set(1 / renderer.domElement.width, 1 / renderer.domElement.height);
      speedTrails.geometry.setDrawRange(0, density * 6);
      speedTrails.visible = true;
    }

    function render(scene, camera, dt, telemetry, paused, cameraCut = false, view, heatSources, heatClearDepth = 1, warmView, seat = Number(view === 'cockpit')) {
      renderer.getDrawingBufferSize(size);
      if (size.x !== target.width || size.y !== target.height) {
        target.setSize(size.x, size.y);
      }
      // 通过相邻帧的镜头姿态估计屏幕拖影，速度只增加边缘方向的拖影。
      const pilotsView = view === 'follow' || view === 'cockpit';
      const flying = blurEnabled && pilotsView && !paused && !cameraCut && telemetry?.state === 'flying';
      const t = Math.min(0.05, Math.max(0, dt));
      desiredMotion.set(0, 0, 0);
      if (flying && camera === previousCamera && t > 0) {
        turn.copy(orientation).invert().multiply(camera.quaternion);
        aim.set(0, 0, -1).applyQuaternion(turn);
        // 换算到约 60 Hz 的曝光时长，帧率降低时避免拖影突然拉长。
        const exposure = Math.min(2.2, 1 / (60 * t));
        const strength = exposure * (view === 'cockpit' ? .22 : .40);
        const roll = 2 * Math.atan2(turn.z, Math.abs(turn.w)) * Math.sign(turn.w);
        desiredMotion.set(T.MathUtils.clamp(aim.x * strength, -.034, .034),
          T.MathUtils.clamp(aim.y * strength, -.034, .034), T.MathUtils.clamp(roll * strength, -.098, .098));
      }
      if (flying) motion.lerp(desiredMotion, 1 - Math.exp(-t * 25));
      else motion.set(0, 0, 0);
      orientation.copy(camera.quaternion);
      previousCamera = camera;
      const grade = uniforms.grade.value;
      if (uniforms.retro.value) grade.set(1.0, .15, .040);
      else if (pilotsView) grade.set(T.MathUtils.lerp(1.105, 1.045, seat), T.MathUtils.lerp(1, .64, seat), T.MathUtils.lerp(.145, .068, seat));
      else if (view === 'overview' || view === 'plan') grade.set(1.135, .43, .05);
      else grade.set(1.075, .85, .105);
      uniforms.foregroundDepth.value = flying ? (view === 'cockpit' ? 1 - camera.near / 1.1 : heatClearDepth) : 0;
      updateHeat(heatSources, telemetry?.time);
      const affected = view !== 'cinematic' && telemetry && ['flying', 'paused'].includes(telemetry.state);
      uniforms.impairment.value.set(
        affected ? telemetry.visionGrey || 0 : 0, affected ? telemetry.visionBlack || 0 : 0,
        affected ? telemetry.visionRed || 0 : 0, affected ? telemetry.visionBlur || 0 : 0
      );
      uniforms.texel.value.set(1 / size.x, 1 / size.y);
      renderer.info.autoReset = false;
      renderer.info.reset();
      renderer.setRenderTarget(target);
      try {
        // 预热与实际三维绘制使用同一个后期目标，复用对应的着色器。
        if (warmView) warmView();
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
      }
      renderer.render(output, flatCamera);
    }

    return {
      render, heatAvailable, setSampling, speedTrails, updateFlightFlow,
      releaseTarget() { target.dispose(); },
      get speedFlow() { return uniforms.flow.value.w; },
      setMotionBlur(enabled) { blurEnabled = Boolean(enabled); },
      setRetro(enabled) { uniforms.retro.value = enabled ? 1 : 0; }
    };
  };
})();

