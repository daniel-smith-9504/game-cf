(() => {
  'use strict';

  window.AirshowRetroSurfaces = {
    create(T) {
      const enabled = { value: false };
      const registered = new WeakSet();
      const varying = 'uniform bool airshowRetroSurface;\nvarying vec4 vAirshowVertexLight;';

      // 蒙皮用天空、地平线和地面三层宽色带描出曲面。环境色和光照共用天气参数。
      const paintedReflection = `
        #if NUM_HEMI_LIGHTS > 0
          vec3 up = hemisphereLights[0].direction;
          float elevation = dot(reflect(-geometryViewDir, nonPerturbedNormal), up);
          float skyMix = smoothstep(-.30, .24, elevation);
          float horizon = 1.0 - smoothstep(.035, .48, abs(elevation - .17));
          vec3 skyTint = hemisphereLights[0].skyColor * vec3(.65, .84, 1.05);
          vec3 groundTint = hemisphereLights[0].groundColor * vec3(1.15, .94, .68);
          vec3 reflectedSky = mix(groundTint * .74, skyTint * .78, skyMix) + skyTint * horizon;
          float grazing = 1.0 - saturate(dot(nonPerturbedNormal, geometryViewDir));
          vec3 coatTint = mix(vec3(.23), sqrt(clamp(diffuseColor.rgb, 0.0, 1.0)), .75);
          outgoingLight = outgoingLight * mix(.79, .91, skyMix) + coatTint * reflectedSky * (.28 + .25 * grazing);
        #endif`;

      // 沿用引擎算好的灯色和实时阴影，只把太阳、补光和轮廓光的明暗移到顶点求值。
      const directionalLights = T.ShaderChunk.lights_fragment_begin.replace(
        /(getDirectionalLightInfo\( directionalLight, directLight \);[\s\S]*?)(RE_Direct\([^;]+;)/,
        (_, setup, modern) => setup + `
          #if UNROLLED_LOOP_INDEX < 3
          if (airshowRetroSurface) {
            #ifdef FLAT_SHADED
              float facing = dot(geometryNormal, directLight.direction);
            #else
              float facing = vAirshowVertexLight[ UNROLLED_LOOP_INDEX ];
              #ifdef DOUBLE_SIDED
                facing *= faceDirection;
              #endif
            #endif
            reflectedLight.directDiffuse += max(facing, 0.0) * directLight.color * BRDF_Lambert(material.diffuseColor);
            #if UNROLLED_LOOP_INDEX == 0
              vec3 gloss = mix(vec3(.034), diffuseColor.rgb * .26, metalness);
              #ifdef FLAT_SHADED
                float highlight = pow(max(0.0, dot(geometryNormal, normalize(directLight.direction + geometryViewDir))), 14.0);
              #else
                float highlight = vAirshowVertexLight.w;
              #endif
              reflectedLight.directSpecular += directLight.color * gloss * highlight;
            #endif
          } else
          #endif
          { ${modern} }`
      );

      function prepare(material) {
        if (!material?.isMeshStandardMaterial || registered.has(material)) return;
        // 透明玻璃、机灯和低粗糙度的座舱反射保留原材质。机坪贴图的透明边缘仍参与着色。
        if ((material.transparent && !material.userData.photo) || material.roughness < .36 ||
          material.transmission > 0 || material.emissive.getHex() !== 0) return;
        registered.add(material);
        const airframe = material.userData.airframePaint === true;
        const original = material.onBeforeCompile;
        // 默认缓存键读取回调源码；自定义键则可能随材质状态改变，沿用它的实时取值。
        const cacheKey = material.customProgramCacheKey === T.Material.prototype.customProgramCacheKey
          ? () => original.toString() : material.customProgramCacheKey;
        material.customProgramCacheKey = () => cacheKey.call(material) + (airframe ? ':airshow-skin' : ':airshow-vertex-light');
        material.onBeforeCompile = function (shader, renderer) {
          original.call(this, shader, renderer);
          // 极高画质岛屿会先调用近景岛屿材质的编译回调。
          if (shader.uniforms.airshowRetroSurface) return;
          shader.uniforms.airshowRetroSurface = enabled;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
              ${varying}
              #if NUM_DIR_LIGHTS > 0
                struct DirectionalLight { vec3 direction; vec3 color; };
                uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
              #endif`)
            .replace('#include <project_vertex>', `#include <project_vertex>
              vAirshowVertexLight = vec4(0.0);
              #if NUM_DIR_LIGHTS > 0 && !defined(FLAT_SHADED)
              if (airshowRetroSurface) {
                vec3 n = normalize(transformedNormal);
                #pragma unroll_loop_start
                for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
                  #if UNROLLED_LOOP_INDEX < 3
                    vAirshowVertexLight[ i ] = floor(dot(n, directionalLights[ i ].direction) * 14.0 + .5) / 14.0;
                  #endif
                }
                #pragma unroll_loop_end
                vec3 halfVector = normalize(directionalLights[0].direction + normalize(-mvPosition.xyz));
                vAirshowVertexLight.w = pow(max(0.0, dot(n, halfVector)), 14.0);
              }
              #endif`);
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\n${varying}`)
            .replace('#include <map_fragment>', `
              #ifdef USE_MAP
              if (airshowRetroSurface) diffuseColor *= texture2D(map, vMapUv, .85);
              else {
                #include <map_fragment>
              }
              #endif`)
            // 保留跑道、楼面和岛屿自有的渐远采样，也保留极高画质叠加坡面时使用的采样语句。
            .replace(/(float (mipBias|airportMip) = [^;]+;)/g, '$1\n              if (airshowRetroSurface) $2 += .85;')
            .replace('#include <lights_physical_fragment>', `
              if (airshowRetroSurface) {
                normal = nonPerturbedNormal;
                metalnessFactor *= .42;
              }
              #include <lights_physical_fragment>`)
            .replace('#include <lights_fragment_begin>', directionalLights)
            .replace('#include <opaque_fragment>', `
              if (airshowRetroSurface) {
                outgoingLight = reflectedLight.directDiffuse * vec3(1.055, 1.012, .95)
                  + reflectedLight.indirectDiffuse * vec3(.88, .95, 1.04)
                  + reflectedLight.directSpecular + reflectedLight.indirectSpecular * .24 + totalEmissiveRadiance;
                ${airframe ? paintedReflection : ''}
              }
              #include <opaque_fragment>`);
        };
        material.needsUpdate = true;
      }

      return {
        register(root) {
          if (root?.isMaterial) prepare(root);
          else root?.traverse(node => {
            if (!node.isMesh) return;
            if (Array.isArray(node.material)) node.material.forEach(prepare);
            else prepare(node.material);
          });
        },
        setEnabled(value) { enabled.value = Boolean(value); },
      };
    },
  };
})();
