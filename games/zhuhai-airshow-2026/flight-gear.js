(() => {
  'use strict';

  const T = window.THREE;
  const up = new T.Vector3(0, 1, 0);
  const vertical = new T.Vector3(0, 0, 1);
  const halfPi = Math.PI * .5;
  const clamp = T.MathUtils.clamp;
  const ease = (value, start, end) => T.MathUtils.smoothstep(value, start, end);
  const gearControllers = new WeakMap();
  const skinSamples = new Map();

  // 数值属于展示网格的本地坐标。前向为 -Z，轮胎接触平面按同一机型统一。
  const j20 = {
    nose: [0, -.360, -2.72],
    main: [.75, -.47, .40],
    contact: -1.17,
    skin: 0x687680,
    noseRadius: .134,
    mainRadius: .191,
    mainSplay: .092,
    mainTrail: .083,
    teeth: true
  };
  const falcon = { ...j20, nose: [0, -.392, -2.54], main: [.82, -.485, .48], contact: -1.14, noseRadius: .121, mainRadius: .177 };
  const flanker = { ...j20, nose: [0, -.393, -2.61], main: [.76, -.47, .46], contact: -1.20,
    noseRadius: .139, mainRadius: .208, mainSplay: .124, mainTrail: .119, teeth: false };
  const trainer = { ...j20, nose: [0, -.335, -2.14], main: [.68, -.401, .40], contact: -1.03,
    noseRadius: .107, mainRadius: .155, mainSplay: .103, mainTrail: .075, teeth: false };
  const transportDoor = { width: .32, offsetZ: -.065 };
  const profiles = {
    j20a: { ...j20, skin: 0x6c747a, innerDoor: 0x89928f },
    j35a: { ...falcon, skin: 0x617079 },
    j35: { ...falcon, skin: 0x6f7d86, twins: true },
    j50: { ...falcon, nose: [0, -.313, -2.34], main: [.89, -.37, .65], contact: -1.04,
      noseRadius: .117, mainRadius: .172, twins: true, skin: 0x465058, teeth: false },
    j10c: { ...j20, nose: [0, -.535, -1.63], main: [.50, -.60, .59], contact: -1.29,
      noseRadius: .128, mainRadius: .179, mainSplay: .139, mainTrail: .114, skin: 0x28465f, teeth: false },
    j16: { ...flanker, skin: 0x738a9a, twins: true },
    j16d: { ...flanker, skin: 0x75818a, twins: true },
    j15t: { ...flanker, skin: 0x8797a1, twins: true },
    su35s: { ...flanker, skin: 0xaebfce, twins: true },
    su30sm: { ...flanker, skin: 0xb5c3c9, twins: true },
    jl15: { ...trainer, skin: 0x8797a2 },
    l15e: { ...trainer, skin: 0x1e2b35 },
    y20b: {...flanker,nose:[0,-.57,-3.18],main:[.88,-.65,.65],contact:-1.85,noseRadius:.18,mainRadius:.23,
      twins:true,bogie:3,skin:0x63757d,mainDoor:transportDoor},
    yy20a: {...flanker,nose:[0,-.57,-3.18],main:[.88,-.65,.65],contact:-1.85,noseRadius:.18,mainRadius:.23,
      twins:true,bogie:3,skin:0x57626b,mainDoor:transportDoor},
    kj500a: {...flanker,nose:[0,-.50,-3.1],main:[.57,-.49,.38],contact:-1.48,noseRadius:.145,mainRadius:.21,twins:true,skin:0x9eaead},
    kj600: {...flanker,nose:[0,-.48,-2.65],main:[1.32,-.30,.28],contact:-1.45,noseRadius:.145,mainRadius:.22,twins:true,skin:0x859098,
      mainDoor:{width:.32}},
    h6k: {...flanker,nose:[0,-.43,-3.0],main:[.72,-.53,.65],contact:-1.55,noseRadius:.16,mainRadius:.22,twins:true,bogie:2,skin:0xb4b9b8},
    ag600: {...flanker,nose:[0,-.71,-2.88],main:[.56,-.37,.92],contact:-1.83,noseRadius:.16,mainRadius:.23,twins:true,skin:0xd0d4cf,
      mainDoor:{width:.32,length:.72,offsetZ:.30}},
    wl10b: {...trainer,nose:[0,-.15,-2.75],main:[.69,-.25,.44],contact:-1.04,noseRadius:.115,mainRadius:.16,skin:0x233d64}
  };

  function material(color, metalness = .18, roughness = .58) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }

  function mesh(parent, g, m) {
    const item = new T.Mesh(g, m);
    parent.add(item);
    return item;
  }

  function airframeSurface(raw, id) {
    // 同型号蒙皮在缩略图、机库和编队中共用本地采样结果。
    if (!skinSamples.has(id)) skinSamples.set(id, new Map());
    const samples = skinSamples.get(id);
    const airframeParts = raw.children.slice();
    const meshes = [];
    const origin = new T.Vector3(), direction = new T.Vector3();
    let ray, inverse;
    const hits = [];
    return (position, axis = up) => {
      const key = [position.x, position.y, position.z, axis.x, axis.y, axis.z]
        .map(value => Math.round(value * 1e5)).join('/');
      if (samples.has(key)) return samples.get(key).clone();
      if (!ray) {
        raw.updateWorldMatrix(true, true);
        for (const child of airframeParts) {
          child.traverseVisible(part => {
            if (!part.isMesh || ![].concat(part.material).some(mat => !mat.transparent)) return;
            if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
            meshes.push(part);
          });
        }
        inverse = raw.matrixWorld.clone().invert();
        ray = new T.Raycaster();
      }
      // 装配时从机腹方向求蒙皮交点，返回机体本地坐标。
      origin.copy(position).addScaledVector(axis, -2.5).applyMatrix4(raw.matrixWorld);
      direction.copy(axis).transformDirection(raw.matrixWorld);
      ray.set(origin, direction);
      const hit = ray.intersectObjects(meshes, false, hits)[0];
      hits.length = 0;
      if (!hit) return position.clone();
      const point = hit.point.applyMatrix4(inverse);
      samples.set(key, point);
      return point.clone();
    };
  }

  function cylinder(parent, radius, mat, tip = radius, segments = 16) {
    return mesh(parent, new T.CylinderGeometry(radius, tip, 1, segments), mat);
  }

  function connect(part, from, to) {
    const axis = new T.Vector3().subVectors(to, from);
    part.scale.y = axis.length();
    part.position.copy(from).addScaledVector(axis, .5);
    part.quaternion.setFromUnitVectors(up, axis.normalize());
  }

  function shaft(parent, from, to, radius, mat, tip) {
    const part = cylinder(parent, radius, mat, tip);
    connect(part, from, to);
    return part;
  }

  function marker(parent, p, size, mat) {
    const part = mesh(parent, new T.SphereGeometry(size, 10, 7), mat);
    part.position.copy(p);
    return part;
  }

  function lathe(parent, points, mat) {
    return mesh(parent, new T.LatheGeometry(points.map(([radius, h]) => new T.Vector2(radius, h)), 36), mat);
  }

  function disc(parent, radius, axial, thickness, mat, segments = 24) {
    const part = cylinder(parent, radius, mat, radius, segments);
    part.position.y = axial;
    part.scale.y = thickness;
    return part;
  }

  function wheel(parent, radius, width, lateral, paint) {
    const pivot = new T.Group();
    pivot.position.x = lateral;
    pivot.rotation.z = -halfPi;
    const rim = new T.Group();
    pivot.add(rim);
    parent.add(pivot);
    const side = width * .5;
    lathe(rim, [
      [radius * .49, -side * .93], [radius * .67, -side], [radius * .82, -side],
      [radius * .92, -side * .92], [radius * .983, -side * .68], [radius, -side * .45],
      [radius, -side * .28], [radius * .974, -side * .23], [radius * .974, -side * .16],
      [radius, -side * .11], [radius, .11 * side], [radius * .974, .16 * side],
      [radius * .974, .23 * side], [radius, .28 * side], [radius, .45 * side],
      [radius * .983, .68 * side], [radius * .92, .92 * side], [radius * .82, side],
      [radius * .67, side], [radius * .49, side * .93]
    ], paint.rubber);
    disc(rim, radius * .556, 0, width * .91, paint.hub);
    for (const face of [-1, 1]) {
      disc(rim, radius * .487, face * side * .88, .011, paint.shadow);
      disc(rim, radius * .219, face * side * 1.02, .025, paint.hub, 16);
      disc(rim, radius * .107, face * side * 1.19, .011, paint.metal, 12);
      const bolts = new T.InstancedMesh(new T.CylinderGeometry(radius * .042, radius * .047, .009, 6), paint.metal, 8);
      const place = new T.Object3D();
      for (let i = 0; i < bolts.count; i++) {
        const a = i * Math.PI * .25;
        place.position.set(Math.cos(a) * radius * .313, face * side * 1.04, Math.sin(a) * radius * .313);
        place.updateMatrix();
        bolts.setMatrixAt(i, place.matrix);
      }
      bolts.instanceMatrix.needsUpdate = true;
      rim.add(bolts);
    }
    return rim;
  }

  function plate(parent, outline, fit, paint) {
    const shape = new T.Shape();
    outline.forEach(([x, z], index) => index ? shape.lineTo(x, z) : shape.moveTo(x, z));
    shape.closePath();
    const shell = new T.ExtrudeGeometry(shape, { depth: .018, bevelEnabled: false, curveSegments: 1 });
    shell.rotateX(halfPi);
    const p = shell.attributes.position;
    const vertices = [], colors = [];
    for (const face of shell.groups) {
      for (let i = face.start; i < face.start + face.count; i += 3) {
        const a = new T.Vector3().fromBufferAttribute(p, i);
        const b = new T.Vector3().fromBufferAttribute(p, i + 1);
        const c = new T.Vector3().fromBufferAttribute(p, i + 2);
        const cap = face.materialIndex === 0;
        const inner = paint.innerDoor && a.y > -.009;
        const color = cap ? (inner ? paint.innerDoor : paint.skin) : paint.seal;
        // 盖板内部也贴着曲面采样，避免收起时三角面穿进机腹。
        const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5);
        for (const {x, y, z} of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) {
          vertices.push(x, y + fit(x, z), z);
          colors.push(color.r, color.g, color.b);
        }
      }
    }
    shell.dispose();
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return mesh(parent, geometry, paint.panel);
  }

  function door(root, pivot, side, width, length, teeth, paint, skinAt) {
    // 两个铰链座贴紧蒙皮。盖板只绕这条轴旋转，铰链座始终固定在机体上。
    const front = skinAt(pivot.clone().addScaledVector(vertical, -length * .30)).addScaledVector(up, -.009);
    const rear = skinAt(pivot.clone().addScaledVector(vertical, length * .30)).addScaledVector(up, -.009);
    const axis = rear.clone().sub(front);
    const span = axis.length() * .5;
    const hinge = new T.Group();
    hinge.name = '起落架舱门铰链';
    hinge.position.copy(front).lerp(rear, .5);
    hinge.quaternion.setFromUnitVectors(vertical, axis.normalize());
    root.add(hinge);
    const flap = new T.Group();
    flap.name = '起落架舱门';
    hinge.add(flap);
    const normal = up.clone().applyQuaternion(hinge.quaternion);
    const heights = new Map();
    const fit = (x, z) => {
      if (Math.abs(x) < .00001) return 0;
      const key = x + '/' + z;
      if (!heights.has(key)) {
        const point = new T.Vector3(x, 0, z).applyQuaternion(hinge.quaternion).add(hinge.position);
        heights.set(key, skinAt(point, normal).sub(point).dot(normal) - .006);
      }
      return heights.get(key);
    };
    const x = -side * width;
    const t = length * .5;
    const outline = [[0, -t * .94], [x * .74, -t], [x * .95, -t * .72]];
    if (teeth) {
      for (let i = 0; i < 7; i++) outline.push([x * (i % 2 ? .89 : 1), t * (-.59 + i * .20)]);
    } else outline.push([x, -t * .50], [x, t * .56]);
    outline.push([x * .92, t * .76], [x * .70, t], [0, t * .93]);
    plate(flap, outline, fit, paint);
    const ribX = x * .41, ribZ = t * .68;
    const rib = shaft(flap, new T.Vector3(ribX, fit(ribX, -ribZ) + .005, -ribZ),
      new T.Vector3(ribX, fit(ribX, ribZ) + .005, ribZ), .012, paint.frame);
    for (const z of [-span, span]) {
      const halfPin = length * .052;
      const pin = shaft(hinge, new T.Vector3(0, 0, z - halfPin), new T.Vector3(0, 0, z + halfPin), .021, paint.hub);
      pin.name = '舱门铰链销';
    }
    return angle => {
      flap.rotation.z = angle;
      rib.visible = Math.abs(angle) > .18;
    };
  }

  function leg(root, profile, paint, side, skinAt) {
    const nose = side === 0;
    const [x, y, z] = nose ? profile.nose : profile.main;
    const mount = new T.Vector3(nose ? x : x * side, y + .044, z);
    mount.y = skinAt(mount).y + .037;
    const radius = nose ? profile.noseRadius : profile.mainRadius;
    const wheelDrop = profile.contact - mount.y + radius;
    const wheelTrail = nose ? .037 : profile.mainTrail;
    const wheelSplay = nose ? 0 : side * profile.mainSplay;
    const axle = new T.Vector3(wheelSplay, wheelDrop, wheelTrail);
    const strutEnd = axle.clone().multiplyScalar(.79);
    const joint = new T.Vector3();
    const shoulder = new T.Vector3(wheelSplay * .19, wheelDrop * .17, wheelTrail * .17);
    const folding = new T.Group();
    folding.name = nose ? '前起落架' : side < 0 ? '左主起落架' : '右主起落架';
    root.add(folding);
    marker(folding, joint, radius * .28, paint.hub);
    shaft(folding, joint, axle.clone().multiplyScalar(.55), radius * .225, paint.frame, radius * .185);
    shaft(folding, axle.clone().multiplyScalar(.52), strutEnd, radius * .142, paint.metal);
    marker(folding, strutEnd, radius * .154, paint.hub);
    const armOffset = nose ? radius * .275 : radius * .18;
    shaft(folding, strutEnd, axle.clone().add(new T.Vector3(armOffset, 0, 0)), radius * .111, paint.frame);
    if (nose) {
      shaft(folding, strutEnd, axle.clone().add(new T.Vector3(-armOffset, 0, 0)), radius * .098, paint.frame);
    }
    shaft(folding, axle.clone().add(new T.Vector3(-radius * .37, 0, 0)),
      axle.clone().add(new T.Vector3(radius * .37, 0, 0)), radius * .122, paint.hub);

    // 扭力剪刀、活塞和制动管随架体转动，舱内的拉杆独立更新铰点。
    const scissorA = axle.clone().multiplyScalar(.42).add(new T.Vector3(radius * .12, 0, radius * .11));
    const scissorB = axle.clone().multiplyScalar(.59).add(new T.Vector3(radius * .15, 0, radius * .33));
    const scissorC = axle.clone().multiplyScalar(.77).add(new T.Vector3(radius * .12, 0, radius * .11));
    shaft(folding, scissorA, scissorB, radius * .065, paint.frame);
    shaft(folding, scissorB, scissorC, radius * .065, paint.frame);
    marker(folding, scissorB, radius * .091, paint.hub);
    const hose = new T.CatmullRomCurve3([
      shoulder.clone().add(new T.Vector3(-radius * .17, 0, 0)),
      axle.clone().multiplyScalar(.38).add(new T.Vector3(-radius * .25, 0, -radius * .15)),
      axle.clone().multiplyScalar(.68).add(new T.Vector3(-radius * .21, 0, -radius * .18)),
      axle.clone().add(new T.Vector3(-radius * .23, radius * .10, -radius * .08))
    ]);
    mesh(folding, new T.TubeGeometry(hose, 14, radius * .028, 6, false), paint.hose);
    const wheels = new T.Group();
    wheels.position.copy(axle);
    folding.add(wheels);
    let rims;
    if (profile.bogie && !nose) {
      // 重型飞机的主起落架使用多组并排双轮。
      rims = Array.from({ length: profile.bogie }, (_, index) => {
        const truck = new T.Group();
        truck.position.z = (index - (profile.bogie - 1) / 2) * radius * 2.2;
        wheels.add(truck);
        return [-radius * .43, radius * .43].map(offset => wheel(truck, radius, radius * .58, offset, paint));
      }).flat();
    } else {
      rims = nose && profile.twins
        ? [-radius * .365, radius * .365].map(offset => wheel(wheels, radius, radius * .58, offset, paint))
        : [wheel(wheels, radius, radius * (nose ? .62 : .69), 0, paint)];
    }
    const anchor = mount.clone().add(new T.Vector3(nose ? -.104 : side * -.267, .10, nose ? .29 : .26));
    anchor.y = skinAt(anchor).y + .065;
    const hold = cylinder(root, radius * .123, paint.frame, radius * .106, 12);
    const piston = cylinder(root, radius * .069, paint.metal, radius * .064, 12);
    const end = new T.Vector3(), mid = new T.Vector3();

    const flaps = [];
    if (nose) {
      const length = radius * 5.12;
      for (const face of [-1, 1]) {
        const halfWidth = radius * (profile.twins ? 1.45 : 1.02);
        const pivot = new T.Vector3(face * halfWidth, y, z + length * .19);
        flaps.push({ face, open: door(root, pivot, face, halfWidth, length, profile.teeth, paint, skinAt) });
      }
    } else {
      const length = profile.mainDoor?.length ?? radius * 4.28;
      const width = profile.mainDoor?.width ?? radius * 2.1;
      const pivot = new T.Vector3(side * (x + width * .045), y, z + (profile.mainDoor?.offsetZ ?? .017));
      flaps.push({ face: side, open: door(root, pivot, side, width, length, profile.teeth, paint, skinAt) });
    }

    return {
      contact: new T.Vector3(mount.x + axle.x, profile.contact, mount.z + axle.z),
      compress(depth) {
        folding.position.y = mount.y + depth;
        this.contact.y = profile.contact + depth;
      },
      setExtension(value) {
        const movement = ease(value, .18, .9);
        const opening = ease(value, 0, .25);
        folding.visible = value > .075;
        hold.visible = piston.visible = value > .17;
        folding.position.copy(mount);
        folding.position.y += (1 - movement) * (nose ? .14 : .155);
        if (nose) folding.rotation.set(-(1 - movement) * 1.74, 0, 0);
        else folding.rotation.set((1 - movement) * .22, 0, -side * (1 - movement) * 1.72);
        for (const { face, open } of flaps) open(face * opening * (nose ? 1.38 : 1.78));
        end.copy(axle).multiplyScalar(.55).applyQuaternion(folding.quaternion).add(folding.position);
        mid.copy(anchor).lerp(end, .58);
        connect(hold, anchor, mid);
        connect(piston, mid, end);
      },
      spin(turn) { for (const rim of rims) rim.rotation.y += turn; }
    };
  }

  window.addAirshowLandingGear = (raw, id) => {
    const profile = Object.hasOwn(profiles, id) ? profiles[id] : null;
    if (!profile) return null;
    if (gearControllers.has(raw)) return gearControllers.get(raw);
    const skinAt = airframeSurface(raw, id);
    const group = new T.Group();
    group.name = '起落架与舱门';
    raw.add(group);
    const paint = {
      skin: new T.Color(profile.skin), seal: new T.Color(0x465258),
      innerDoor: profile.innerDoor ? new T.Color(profile.innerDoor) : null,
      panel: new T.MeshStandardMaterial({ vertexColors: true, metalness: .18, roughness: .55 }),
      frame: material(0xb2bbba, .31, .43), metal: material(0xa6b6bf, .72, .29),
      hub: material(0x838e92, .58, .42), shadow: material(0x42494d, .29, .61),
      rubber: material(0x27292a, .04, .91), hose: material(0x343a3a, .10, .82)
    };
    // 舱门、轮胎和紧固件在同一个模型内共享材质，销毁时由每种材质的一个网格释放。
    const shared = new Set(Object.values(paint).filter(item => item?.isMaterial));
    const legs = [-1, 0, 1].map(side => leg(group, profile, paint, side, skinAt));
    group.traverse(part => {
      if (shared.delete(part.material)) part.userData.ownMaterial = true;
    });
    let position = -1, compression = 0;
    const controller = {
      group,
      extendedDepth: -profile.contact,
      contacts: legs.map(item => item.contact),
      // 轮轴与接地点同步上移，机身跟随贴地校正下沉。
      setCompression(amount) {
        const depth = position >= .95 ? amount * -profile.contact : 0;
        if (compression === depth) return;
        compression = depth;
        for (const item of legs) item.compress(depth);
      },
      setExtension(amount) {
        if (!Number.isFinite(amount)) return;
        const value = clamp(amount, 0, 1);
        if (position === value) return;
        if (compression) controller.setCompression(0);
        position = value;
        for (const item of legs) item.setExtension(value);
      },
      spinWheels(radians) {
        if (Number.isFinite(radians)) for (const item of legs) item.spin(radians);
      }
    };
    controller.setExtension(0);
    gearControllers.set(raw, controller);
    return controller;
  };
})();
