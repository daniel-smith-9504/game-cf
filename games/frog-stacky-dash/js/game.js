import * as THREE from '../lib/three.module.min.js';
import { CONFIG } from './config.js?v=1.6.0';
import { buildLevel, generateProceduralIsland } from './levels.js?v=1.5.0';
import { buildCharacterRig, getCoinSkinMaterial, createBridgeDiscTexture } from './skins.js?v=1.6.0';

const CELL_SIZE = 1.05;
const ISLAND_HEIGHT = 2.8;
const TILE_THICKNESS = 0.056;
const MAX_STACK_INSTANCES = 800;

function createCheckerTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMultiplierTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 96);
  ctx.font = '900 54px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.strokeText(text, 128, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 128, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class StackyDashGame {
  constructor(container, audio, callbacks) {
    this.container = container;
    this.audio = audio;
    this.cb = callbacks || {};

    this.state = 'ready'; // ready | playing | bridging | finishing | dying | ended
    this.mode = 'normal';
    this.levelData = null;

    this.islands = []; // 运行时 3D 岛屿对象数组
    this.currentIslandIdx = 0;
    this.endlessCleared = 0;
    this.endlessNextSeed = 1000;
    this.lastIslandEndZ = 0;
    this.speedTimeLeft = CONFIG.SPEED_MODE_SECONDS;
    this.stepsLeft = 0;
    this.islandStepLimit = 0;

    // 玩家网格与运动状态
    this.gridR = 0;
    this.gridC = 0;
    this.moveDir = null; // { dr, dc }
    this.bufferedDir = null;
    this.movingTo = null; // { r, c, startPos, targetPos, progress }
    this.islandEntrySnapshot = null;

    // 堆叠与计数
    this.stackCount = 5;
    this.maxStackReached = 5;
    this.collectedMapTiles = 0;
    this.bonusCoinsThisRun = 0;
    this.keysCollected = 0;
    this.totalKeys = 2;
    this.shieldUsedThisRun = false;
    this.hasStartShield = false;
    this.doubleRate = 0;
    this.coinBonusMult = 1;
    this.fullUnlocked = false;
    this.lockedSkinStage = -1;
    this.lockedCoinStage = 0;
    this.autoEvolveCoins = true;
    this.ownedSkins = [0];
    this.ownedCoins = [0];
    this.currentSkinStage = 0;
    this.currentCoinStage = 0;

    // 过桥、终点与通关庆祝状态
    this.bridgeState = null;
    this.finishState = null;
    this.celebrateState = null;
    this.deathState = null;
    this.finishGroup = null;
    this.chestLid = null;

    // 特效粒子、抖动与小跳蛙 Q 弹果冻弹跳物理状态
    this.particles = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.frogSquishTime = 0;
    this.frogHopPhase = 0;
    this.frogImpactTimer = 0;
    this.frogFacing = 1; // 1 = 朝左, -1 = 朝右

    this.initThree();
    this.initEnvironment();
    this.initPlayerRig(0);

    this.clock = new THREE.Clock();
    this.animFrameId = null;
    this.onResizeBound = () => this.onResize();
    window.addEventListener('resize', this.onResizeBound);
    this.loop();
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x4dc9ff);
    this.scene.fog = new THREE.Fog(0xfff4a8, 42, 110);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 200);
    this.camera.position.set(0, 14, 13);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.container.appendChild(this.renderer.domElement);

    // 明亮通透的广告级夏日阳光照明（高饱和不发暗）
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xfff099, 1.15);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfffdf5, 1.25);
    dirLight.position.set(14, 28, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    const d = 24;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);
    this.dirLight = dirLight;

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    // 共享几何与材质（将圆柱顶面绕 Y 轴逆时针转 +90°，校正 Three.js 默认顶面 UV 偏转，使硬币图案正朝屏幕上方！）
    this.tileGeo = new THREE.CylinderGeometry(0.42, 0.42, TILE_THICKNESS, 18);
    this.tileGeo.rotateY(Math.PI / 2);
    this.bridgeDiscGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16);
    this.bridgeDiscMat = new THREE.MeshStandardMaterial({
      map: createBridgeDiscTexture(),
      roughness: 0.45,
      metalness: 0.25
    });
  }

  initEnvironment() {
    // 原广告同款高饱和明亮柠檬黄沙漠地面
    const groundGeo = new THREE.PlaneGeometry(260, 280);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xffe44d, roughness: 0.85, metalness: 0.0 });
    this.desertGround = new THREE.Mesh(groundGeo, groundMat);
    this.desertGround.rotation.x = -Math.PI / 2;
    this.desertGround.position.y = -ISLAND_HEIGHT - 0.05;
    this.desertGround.receiveShadow = true;
    this.scene.add(this.desertGround);

    // 低多边形仙人掌池
    this.cactusGroup = new THREE.Group();
    this.scene.add(this.cactusGroup);
  }

  createCactus(x, z, scale = 1) {
    const g = new THREE.Group();
    const mat1 = new THREE.MeshStandardMaterial({ color: 0x45de2c, roughness: 0.55 });
    const mat2 = new THREE.MeshStandardMaterial({ color: 0x8ef745, roughness: 0.5 });

    const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.2, 6, 10), mat1);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    g.add(trunk);

    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 5, 8), mat2);
    armL.position.set(-0.62, 1.55, 0);
    armL.rotation.z = 0.55;
    armL.castShadow = true;
    g.add(armL);

    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.95, 5, 8), mat2);
    armR.position.set(0.58, 1.95, 0.1);
    armR.rotation.z = -0.5;
    armR.castShadow = true;
    g.add(armR);

    g.position.set(x, -ISLAND_HEIGHT, z);
    g.scale.setScalar(scale);
    g.rotation.y = (x * 1.7 + z * 0.9) % (Math.PI * 2);
    return g;
  }

  populateCactiAround(zStart, zEnd) {
    for (let z = zStart; z >= zEnd; z -= 3.6) {
      for (const side of [-1, 1]) {
        const offset = 5.4 + Math.abs(Math.sin(z * 0.73 + side)) * 6.2;
        const scale = 0.78 + Math.abs(Math.cos(z * 0.41 + side)) * 0.65;
        const cactus = this.createCactus(side * offset, z + Math.sin(z) * 1.1, scale);
        this.cactusGroup.add(cactus);
      }
    }
  }

  initPlayerRig(stageIndex = 0) {
    if (!this.playerAnchor) {
      this.playerAnchor = new THREE.Group();
      this.scene.add(this.playerAnchor);

      // 使用 InstancedMesh 高性能渲染最多 800 层脚下金柱
      this.stackMesh = new THREE.InstancedMesh(
        this.tileGeo,
        getCoinSkinMaterial(this.currentCoinStage),
        MAX_STACK_INSTANCES
      );
      this.stackMesh.castShadow = true;
      this.stackMesh.receiveShadow = true;
      this.stackMesh.count = 0;
      this.playerAnchor.add(this.stackMesh);
      this.dummyObj = new THREE.Object3D();
    }

    if (this.charRig) {
      this.playerAnchor.remove(this.charRig.root);
    }
    this.currentSkinStage = stageIndex;
    this.charRig = buildCharacterRig(stageIndex);
    this.playerAnchor.add(this.charRig.root);
    this.stackMesh.material = getCoinSkinMaterial(this.currentCoinStage);
    this.updateStackVisual();
  }

  applySkinPolicy(fullUnlocked, lockedSkinStage, lockedCoinStage = 0, autoEvolveCoins = true, ownedSkins = [0], ownedCoins = [0]) {
    this.fullUnlocked = fullUnlocked;
    this.lockedSkinStage = lockedSkinStage;
    this.lockedCoinStage = lockedCoinStage;
    this.autoEvolveCoins = autoEvolveCoins;
    this.ownedSkins = Array.isArray(ownedSkins) && ownedSkins.length > 0 ? [...ownedSkins].sort((a, b) => a - b) : [0];
    this.ownedCoins = Array.isArray(ownedCoins) && ownedCoins.length > 0 ? [...ownedCoins].sort((a, b) => a - b) : [0];

    const targetStage = this.computeDesiredSkinStage();
    const targetCoin = this.computeDesiredCoinStage();

    if (targetCoin !== this.currentCoinStage) {
      this.currentCoinStage = targetCoin;
      if (this.stackMesh) {
        this.stackMesh.material = getCoinSkinMaterial(this.currentCoinStage);
      }
      this.refreshCurrentIslandTileMaterials();
    }

    if (targetStage !== this.currentSkinStage) {
      this.initPlayerRig(targetStage);
    }
  }

  computeDesiredSkinStage() {
    if (!this.fullUnlocked) return 0;
    const owned = this.ownedSkins.length > 0 ? this.ownedSkins : [0];
    if (this.lockedSkinStage >= 0 && owned.includes(this.lockedSkinStage)) {
      return this.lockedSkinStage;
    }
    if (owned.length <= 1) return owned[0];
    // 随堆叠高度自动进化：严格只从玩家已拥有的小跳蛙列表中按序进化（每 15 层进一阶）
    const idx = Math.min(owned.length - 1, Math.floor(Math.max(0, this.stackCount - 5) / 15));
    return owned[idx];
  }

  computeDesiredCoinStage() {
    if (!this.fullUnlocked) return 0;
    const owned = this.ownedCoins.length > 0 ? this.ownedCoins : [0];
    // 只有开启了“随层数自动进化”且“同步切换硬币”开关打开时，才从已拥有硬币中随层数进化！
    if (this.lockedSkinStage === -1 && this.autoEvolveCoins) {
      if (owned.length <= 1) return owned[0];
      const idx = Math.min(owned.length - 1, Math.floor(Math.max(0, this.stackCount - 5) / 20));
      return owned[idx];
    }
    if (this.lockedCoinStage >= 0 && owned.includes(this.lockedCoinStage)) {
      return this.lockedCoinStage;
    }
    return owned[0];
  }

  checkSkinEvolution() {
    if (!this.fullUnlocked || this.lockedSkinStage >= 0) return;

    const desiredCoin = this.computeDesiredCoinStage();
    if (desiredCoin !== this.currentCoinStage) {
      this.currentCoinStage = desiredCoin;
      if (this.stackMesh) this.stackMesh.material = getCoinSkinMaterial(this.currentCoinStage);
      this.refreshCurrentIslandTileMaterials();
    }

    const desired = this.computeDesiredSkinStage();
    if (desired !== this.currentSkinStage) {
      const prev = this.currentSkinStage;
      this.initPlayerRig(desired);
      if ((this.state === 'playing' || this.state === 'bridging') && desired > prev) {
        this.audio.playEvolve();
        this.spawnBurst(
          new THREE.Vector3(this.playerAnchor.position.x, this.stackCount * TILE_THICKNESS + 1.2, this.playerAnchor.position.z),
          CONFIG.SKINS[desired].tileColor,
          16
        );
        if (this.cb.onEvolve) {
          this.cb.onEvolve(CONFIG.SKINS[desired]);
        }
      }
    }
  }

  refreshCurrentIslandTileMaterials() {
    const mat = getCoinSkinMaterial(this.currentCoinStage);
    for (const isl of this.islands) {
      if (!isl || !isl.tileMeshes) continue;
      for (const m of isl.tileMeshes.values()) {
        if (!m) continue;
        if (m.children && m.children.length > 0) {
          m.children.forEach((child) => { child.material = mat; });
        } else {
          m.material = mat;
        }
      }
    }
  }

  updateStackVisual() {
    if (!this.stackMesh || !this.charRig) return;
    const visibleCount = Math.min(MAX_STACK_INSTANCES, Math.max(0, Math.floor(this.stackCount)));
    this.stackMesh.count = visibleCount;
    for (let i = 0; i < visibleCount; i++) {
      this.dummyObj.position.set(0, i * TILE_THICKNESS + TILE_THICKNESS * 0.5, 0);
      this.dummyObj.rotation.set(0, 0, 0);
      this.dummyObj.scale.set(1, 1, 1);
      this.dummyObj.updateMatrix();
      this.stackMesh.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.stackMesh.instanceMatrix.needsUpdate = true;
    this.charRig.root.position.y = visibleCount * TILE_THICKNESS;
  }

  isEndlessFamily() {
    return this.mode === 'endless' || this.mode === 'speed' || this.mode === 'steps';
  }

  clearWorld() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    while (this.cactusGroup.children.length > 0) {
      this.cactusGroup.remove(this.cactusGroup.children[0]);
    }
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.islands = [];
    this.particles = [];
    this.finishGroup = null;
    this.chestLid = null;
  }

  // 加载关卡并进入黄金第一屏 ready 待命态
  loadLevel(levelNum, mode = 'normal', saveData = {}) {
    this.clearWorld();
    this.mode = mode;
    this.levelData = buildLevel(levelNum, mode);

    this.fullUnlocked = Boolean(saveData.fullUnlocked);
    this.lockedSkinStage = typeof saveData.lockedSkinStage === 'number' ? saveData.lockedSkinStage : -1;
    this.lockedCoinStage = typeof saveData.lockedCoinStage === 'number' ? saveData.lockedCoinStage : 0;
    this.autoEvolveCoins = saveData.autoEvolveCoins !== undefined ? Boolean(saveData.autoEvolveCoins) : true;
    this.ownedSkins = Array.isArray(saveData.ownedSkins) && saveData.ownedSkins.length > 0 ? [...saveData.ownedSkins].sort((a, b) => a - b) : [0];
    this.ownedCoins = Array.isArray(saveData.ownedCoins) && saveData.ownedCoins.length > 0 ? [...saveData.ownedCoins].sort((a, b) => a - b) : [0];
    this.hasStartShield = Boolean(saveData.startShield && this.fullUnlocked);
    this.shieldUsedThisRun = false;

    const startBonus = (saveData.startTilesLv || 0) * CONFIG.UPGRADES.startTiles.valuePerLv;
    this.doubleRate = (saveData.doubleRateLv || 0) * CONFIG.UPGRADES.doubleRate.valuePerLv;
    this.coinBonusMult = 1 + (saveData.coinBonusLv || 0) * CONFIG.UPGRADES.coinBonus.valuePerLv;

    this.stackCount = this.levelData.startStack + startBonus;
    this.maxStackReached = this.stackCount;
    this.collectedMapTiles = 0;
    this.bonusCoinsThisRun = 0;
    this.keysCollected = 0;
    this.totalKeys = this.levelData.totalKeys || 0;
    this.endlessCleared = 0;
    this.endlessNextSeed = this.levelData.nextEndlessSeed || 9001;
    this.speedTimeLeft = CONFIG.SPEED_MODE_SECONDS;
    this.stepsLeft = 0;
    this.islandStepLimit = 0;

    this.state = 'ready';
    this.moveDir = null;
    this.bufferedDir = null;
    this.movingTo = null;
    this.bridgeState = null;
    this.finishState = null;
    this.celebrateState = null;
    this.deathState = null;

    const initialStage = this.computeDesiredSkinStage();
    this.currentCoinStage = this.computeDesiredCoinStage();
    this.initPlayerRig(initialStage);
    this.charRig.root.rotation.set(0, 0, 0);
    if (this.charRig.sprite) this.charRig.sprite.material.rotation = 0;

    // 沿 -Z 依次建造所有岛屿（相邻岛间距由该岛桥费动态决定，消耗越多桥越长！）
    let cursorZ = 0;

    for (let i = 0; i < this.levelData.islands.length; i++) {
      const def = this.levelData.islands[i];
      const depth = def.rows * CELL_SIZE;
      const centerZ = i === 0 ? 0 : cursorZ - depth * 0.5;
      const islandObj = this.buildIslandMesh(def, centerZ, i);
      this.islands.push(islandObj);
      const gap = def.bridgeGap || 9.0;
      cursorZ = centerZ - depth * 0.5 - gap;
      this.lastIslandEndZ = centerZ - depth * 0.5;
    }

    // 在相邻岛屿之间建造弯曲黑色细轨道
    for (let i = 0; i < this.islands.length - 1; i++) {
      this.buildBridgeRailBetween(this.islands[i], this.islands[i + 1]);
    }

    // 非无尽系列模式：在最后一座岛后方建造黑白终点线 + 阶梯倍率长坡 + 大宝箱！
    if (!this.isEndlessFamily()) {
      const lastIsl = this.islands[this.islands.length - 1];
      this.buildFinishArea(lastIsl);
      this.populateCactiAround(12, this.lastIslandEndZ - 46);
    } else {
      this.populateCactiAround(12, this.lastIslandEndZ - 26);
    }

    // 放置玩家到第 0 座岛起点
    this.currentIslandIdx = 0;
    const firstIsl = this.islands[0];
    this.gridR = firstIsl.def.start.r;
    this.gridC = firstIsl.def.start.c;
    if (this.mode === 'steps') {
      this.islandStepLimit = firstIsl.def.stepLimit || 12;
      this.stepsLeft = this.islandStepLimit;
    }
    const startWorld = this.cellToWorld(firstIsl, this.gridR, this.gridC);
    this.playerAnchor.position.set(startWorld.x, 0, startWorld.z);
    this.playerAnchor.rotation.set(0, 0, 0);
    this.markCellCollected(firstIsl, this.gridR, this.gridC, false);
    this.saveIslandSnapshot();

    // 立即将相机对齐黄金视角
    this.snapCameraToPlayer();

    if (this.cb.onHudUpdate) {
      this.cb.onHudUpdate(this.getHudSnapshot());
    }
  }

  cellToWorld(island, r, c) {
    const x = (c - (island.def.cols - 1) * 0.5) * CELL_SIZE;
    const z = island.centerZ + (r - (island.def.rows - 1) * 0.5) * CELL_SIZE;
    return new THREE.Vector3(x, 0, z);
  }

  buildIslandMesh(def, centerZ, index) {
    const group = new THREE.Group();
    const width = def.cols * CELL_SIZE + 0.8;
    const depth = def.rows * CELL_SIZE + 0.8;

    // 深灰厚重浮岛底座（清爽炭灰不发死黑）
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x2f343d, roughness: 0.65 });
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(width, ISLAND_HEIGHT, depth), baseMat);
    baseMesh.position.set(0, -ISLAND_HEIGHT * 0.5 - 0.08, centerZ);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.58 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.68 });
    const wallGeo = new THREE.BoxGeometry(CELL_SIZE * 0.98, 0.44, CELL_SIZE * 0.98);
    const floorGeo = new THREE.PlaneGeometry(CELL_SIZE * 0.98, CELL_SIZE * 0.98);

    const collected = Array.from({ length: def.rows }, () => Array(def.cols).fill(false));
    const tileMeshes = new Map();
    const keyMeshes = new Map();
    const keySet = new Set(def.keys.map((k) => `${k.r},${k.c}`));

    const tileMat = getCoinSkinMaterial(this.currentCoinStage);

    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < def.cols; c++) {
        const x = (c - (def.cols - 1) * 0.5) * CELL_SIZE;
        const z = centerZ + (r - (def.rows - 1) * 0.5) * CELL_SIZE;

        if (def.grid[r][c] === 1) {
          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.set(x, 0.14, z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          group.add(wall);
        } else {
          // 浅灰通道底板
          const floor = new THREE.Mesh(floorGeo, floorMat);
          floor.rotation.x = -Math.PI / 2;
          floor.position.set(x, -0.06, z);
          floor.receiveShadow = true;
          group.add(floor);

          // 金色圆片堆（每格放 2 层视觉圆片，饱满闪亮）
          const cellGroup = new THREE.Group();
          for (let k = 0; k < 2; k++) {
            const disc = new THREE.Mesh(this.tileGeo, tileMat);
            disc.position.y = k * TILE_THICKNESS + TILE_THICKNESS * 0.5 - 0.05;
            disc.castShadow = true;
            cellGroup.add(disc);
          }
          cellGroup.position.set(x, 0, z);
          group.add(cellGroup);
          tileMeshes.set(`${r},${c}`, cellGroup);

          // 金色大钥匙
          if (keySet.has(`${r},${c}`)) {
            const keyMesh = this.buildKeyMesh();
            keyMesh.position.set(x, 0.55, z);
            group.add(keyMesh);
            keyMeshes.set(`${r},${c}`, keyMesh);
          }
        }
      }
    }

    // 出口光环标记：若本岛有钥匙未拿完显示红锁，拿齐后变亮蓝畅通！
    const exitPos = new THREE.Vector3(
      (def.exit.c - (def.cols - 1) * 0.5) * CELL_SIZE,
      0.02,
      centerZ + (def.exit.r - (def.rows - 1) * 0.5) * CELL_SIZE
    );
    const hasKeysOnIsland = (def.keys || []).length > 0;
    const exitRingMat = new THREE.MeshBasicMaterial({
      color: hasKeysOnIsland ? 0xef4444 : 0x38bdf8,
      side: THREE.DoubleSide
    });
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.45, 18),
      exitRingMat
    );
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(exitPos.x, -0.03, exitPos.z);
    group.add(exitRing);

    this.worldGroup.add(group);
    return {
      index,
      def,
      centerZ,
      group,
      collected,
      collectedCount: 0,
      keysRemaining: (def.keys || []).length,
      exitRingMat,
      perfectCleared: false,
      tileMeshes,
      keyMeshes,
      bridgeCurve: null,
      bridgeMeshGroup: null
    };
  }

  buildKeyMesh() {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.65,
      roughness: 0.2,
      emissive: 0xd97706,
      emissiveIntensity: 0.35
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 18), goldMat);
    ring.position.set(0, 0.25, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), goldMat);
    shaft.position.set(0, -0.1, 0);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.07), goldMat);
    tooth1.position.set(0.1, -0.22, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.07), goldMat);
    tooth2.position.set(0.08, -0.34, 0);
    g.add(ring, shaft, tooth1, tooth2);
    return g;
  }

  buildBridgeRailBetween(islA, islB) {
    const start = this.cellToWorld(islA, islA.def.exit.r, islA.def.exit.c);
    start.z -= CELL_SIZE * 0.45;
    const end = this.cellToWorld(islB, islB.def.start.r, islB.def.start.c);
    end.z += CELL_SIZE * 0.45;

    const midZ = (start.z + end.z) * 0.5;
    const ctrl1 = new THREE.Vector3(
      start.x + islA.def.bridgeCurveOffset * 0.9,
      -0.06,
      start.z + (midZ - start.z) * 0.65
    );
    const ctrl2 = new THREE.Vector3(
      end.x - islA.def.bridgeCurveOffset * 0.6,
      -0.06,
      end.z - (end.z - midZ) * 0.65
    );

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(start.x, -0.06, start.z),
      ctrl1,
      ctrl2,
      new THREE.Vector3(end.x, -0.06, end.z)
    ]);

    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.11, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.5 });
    const railMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.worldGroup.add(railMesh);

    islA.bridgeCurve = curve;
    islA.railMesh = railMesh;
  }

  buildFinishArea(lastIsl) {
    const group = new THREE.Group();
    const exitPos = this.cellToWorld(lastIsl, lastIsl.def.exit.r, lastIsl.def.exit.c);
    const startZ = exitPos.z - CELL_SIZE * 0.85;
    const startX = exitPos.x;

    // 1. 黑白格子终点线
    const checkerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.3, 1.8),
      new THREE.MeshStandardMaterial({ map: createCheckerTexture(), roughness: 0.6 })
    );
    checkerMesh.position.set(startX, -0.18, startZ - 0.9);
    checkerMesh.receiveShadow = true;
    group.add(checkerMesh);

    // 2. 向上攀升阶梯 + 倍率长坡（1.0x -> 2.5x）
    const steps = this.levelData.finishSteps || 16;
    const stepLen = 1.65;
    const stepRise = 0.24;
    const slopeMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.65 });
    const stairMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 });
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const points = [new THREE.Vector3(startX, 0, exitPos.z - 0.2)];

    for (let i = 0; i < steps; i++) {
      const z = startZ - 2.2 - i * stepLen;
      const y = i * stepRise;
      const isStair = i < 4;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(isStair ? 4.4 : 3.8, ISLAND_HEIGHT + y, stepLen + 0.05),
        isStair ? stairMat : slopeMat
      );
      block.position.set(startX, (y - ISLAND_HEIGHT) * 0.5 - 0.1, z);
      block.receiveShadow = true;
      group.add(block);

      if (!isStair) {
        // 中央黄色双虚线
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.9), laneMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(startX, y - 0.06, z);
        group.add(dash);

        // 左侧倍率标签 (1.0x, 1.1x, ...)
        const multVal = (1.0 + (i - 4) * 0.1).toFixed(1) + 'x';
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(1.5, 0.56),
          new THREE.MeshBasicMaterial({ map: createMultiplierTexture(multVal), transparent: true })
        );
        label.rotation.x = -Math.PI / 2;
        label.position.set(startX - 1.35, y - 0.05, z);
        group.add(label);
      }

      points.push(new THREE.Vector3(startX, y, z));
    }

    // 3. 终点大宝箱高台 + 巨大黑色圆环拱门（1:1 复刻视频结尾！）
    const endY = steps * stepRise;
    const endZ = startZ - 2.2 - steps * stepLen - 2.2;
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, ISLAND_HEIGHT + endY, 5.6),
      slopeMat
    );
    platform.position.set(startX, (endY - ISLAND_HEIGHT) * 0.5 - 0.1, endZ);
    platform.receiveShadow = true;
    group.add(platform);

    // 巨大黑色圆环拱门
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.24, 12, 42),
      new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.4 })
    );
    arch.position.set(startX, endY + 2.8, endZ - 0.4);
    group.add(arch);

    // 金色大宝箱
    const chestGroup = new THREE.Group();
    chestGroup.position.set(startX, endY + 0.1, endZ);
    const chestGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.3 });
    const chestTrim = new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.6, roughness: 0.25 });
    const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.25), chestGold);
    chestBase.position.y = 0.5;
    chestBase.castShadow = true;
    chestGroup.add(chestBase);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.0, -0.62);
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.48, 1.3), chestTrim);
    lidMesh.position.set(0, 0.22, 0.62);
    lidMesh.castShadow = true;
    lidPivot.add(lidMesh);
    chestGroup.add(lidPivot);
    this.chestLid = lidPivot;

    group.add(chestGroup);
    points.push(new THREE.Vector3(startX, endY, endZ + 1.1));

    this.worldGroup.add(group);
    this.finishGroup = group;
    this.finishCurvePoints = points;
    this.finishStartX = startX;
  }

  saveIslandSnapshot() {
    const isl = this.islands[this.currentIslandIdx];
    this.islandEntrySnapshot = {
      islandIdx: this.currentIslandIdx,
      stackCount: this.stackCount,
      collectedMapTiles: this.collectedMapTiles,
      keysCollected: this.keysCollected,
      r: isl.def.start.r,
      c: isl.def.start.c
    };
  }

  // 左上角蓝色 ↩ 按钮：重置当前岛屿（防滑晕，爽快重来）
  restartCurrentIsland() {
    if (this.state !== 'playing' && this.state !== 'ready') return;
    const snap = this.islandEntrySnapshot;
    if (!snap) return;
    const isl = this.islands[snap.islandIdx];
    if (!isl) return;

    this.audio.playClick();
    // 恢复当前岛未收集的金片与钥匙
    for (let r = 0; r < isl.def.rows; r++) {
      for (let c = 0; c < isl.def.cols; c++) {
        isl.collected[r][c] = false;
        const tMesh = isl.tileMeshes.get(`${r},${c}`);
        if (tMesh) tMesh.visible = true;
        const kMesh = isl.keyMeshes.get(`${r},${c}`);
        if (kMesh) kMesh.visible = true;
      }
    }
    isl.collectedCount = 0;
    isl.keysRemaining = (isl.def.keys || []).length;
    if (isl.exitRingMat) {
      isl.exitRingMat.color.setHex(isl.keysRemaining > 0 ? 0xef4444 : 0x38bdf8);
    }
    isl.perfectCleared = false;

    this.stackCount = snap.stackCount;
    this.collectedMapTiles = snap.collectedMapTiles || 0;
    this.keysCollected = snap.keysCollected;
    if (this.mode === 'steps') {
      this.islandStepLimit = isl.def.stepLimit || 12;
      this.stepsLeft = this.islandStepLimit;
    }
    this.gridR = snap.r;
    this.gridC = snap.c;
    this.moveDir = null;
    this.bufferedDir = null;
    this.movingTo = null;

    const pos = this.cellToWorld(isl, this.gridR, this.gridC);
    this.playerAnchor.position.set(pos.x, 0, pos.z);
    this.markCellCollected(isl, this.gridR, this.gridC, false);
    this.updateStackVisual();
    this.state = 'ready';

    if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
    if (this.cb.onReturnReady) this.cb.onReturnReady();
  }

  // 接收四向滑动输入（上/下/左/右）
  handleDirectionInput(dirName) {
    if (
      this.state === 'dying' ||
      this.state === 'ended' ||
      this.state === 'bridging' ||
      this.state === 'finishing' ||
      this.state === 'celebrating'
    ) {
      return;
    }

    const dirMap = {
      up: { dr: -1, dc: 0 },
      down: { dr: 1, dc: 0 },
      left: { dr: 0, dc: -1 },
      right: { dr: 0, dc: 1 }
    };
    const d = dirMap[dirName];
    if (!d) return;

    if (this.state === 'ready') {
      this.state = 'playing';
      if (this.cb.onStartRun) this.cb.onStartRun();
    }

    // 正在滑行中：记入输入缓冲（遇岔路口或撞墙立即无缝转向）
    if (this.movingTo) {
      this.bufferedDir = d;
      return;
    }

    this.tryStartSlide(d);
  }

  canWalk(isl, r, c) {
    if (r < 0 || r >= isl.def.rows || c < 0 || c >= isl.def.cols) return false;
    return isl.def.grid[r][c] === 0;
  }

  tryStartSlide(dir) {
    const isl = this.islands[this.currentIslandIdx];
    const nr = this.gridR + dir.dr;
    const nc = this.gridC + dir.dc;
    if (!this.canWalk(isl, nr, nc)) {
      this.audio.playBump();
      return false;
    }
    if (this.mode === 'steps') {
      if (this.stepsLeft <= 0) {
        this.triggerFallDeath('👣 步数已耗尽！未能找到本岛最优解');
        return false;
      }
      this.stepsLeft = Math.max(0, this.stepsLeft - 1);
      if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
    }
    this.moveDir = dir;
    this.stepToNextCell();
    return true;
  }

  stepToNextCell() {
    const isl = this.islands[this.currentIslandIdx];
    const nr = this.gridR + this.moveDir.dr;
    const nc = this.gridC + this.moveDir.dc;
    if (!this.canWalk(isl, nr, nc)) {
      this.moveDir = null;
      this.movingTo = null;
      this.frogImpactTimer = 0.34; // 撞墙触发超Q弹 duang~ 压扁果冻回弹！
      this.audio.playBump();

      // 步数挑战模式：撞墙停下时如果步数归零且还没踩到出口 E，判定挑战失败！
      if (this.mode === 'steps' && this.stepsLeft <= 0) {
        this.bufferedDir = null;
        this.triggerFallDeath(`👣 本岛 ${this.islandStepLimit} 步极限已用完！差一点就过关了`);
        return;
      }

      // 撞墙后立即消费缓冲方向
      if (this.bufferedDir) {
        const nextD = this.bufferedDir;
        this.bufferedDir = null;
        this.tryStartSlide(nextD);
      }
      return;
    }

    const startPos = this.cellToWorld(isl, this.gridR, this.gridC);
    const targetPos = this.cellToWorld(isl, nr, nc);
    this.movingTo = { r: nr, c: nc, startPos, targetPos, progress: 0 };

    // 更新小跳蛙左右朝向（原图朝左，向右滑自动镜像朝右跳）
    if (this.moveDir.dc === -1) this.frogFacing = 1;
    else if (this.moveDir.dc === 1) this.frogFacing = -1;
  }

  markCellCollected(isl, r, c, grantTiles = true) {
    if (isl.collected[r][c]) return;
    isl.collected[r][c] = true;
    isl.collectedCount = (isl.collectedCount || 0) + 1;

    const tileMesh = isl.tileMeshes.get(`${r},${c}`);
    if (tileMesh) tileMesh.visible = false;

    if (grantTiles) {
      const baseGain = isl.def.tilesPerCell || 2;
      let gain = baseGain;
      if (this.doubleRate > 0 && Math.random() < this.doubleRate) {
        gain *= 2;
      }
      this.collectedMapTiles += baseGain;
      this.stackCount += gain;
      if (this.stackCount > this.maxStackReached) {
        this.maxStackReached = this.stackCount;
      }
      this.audio.playCollectTile();
      this.updateStackVisual();
      this.checkSkinEvolution();

      // 全岛 100% 吃光（除出口格外全部清完）：触发完美全清金币奖励！
      if (!isl.perfectCleared && isl.collectedCount >= isl.def.walkableCount - 1) {
        isl.perfectCleared = true;
        this.bonusCoinsThisRun += 120;
        this.audio.playEvolve();
        const pos = this.cellToWorld(isl, r, c);
        this.spawnBurst(new THREE.Vector3(pos.x, this.stackCount * TILE_THICKNESS + 1.0, pos.z), 0xfacc15, 18);
        if (this.cb.onToast) this.cb.onToast('✨ 全岛完美清空！额外奖励 +120 金币！');
      }
    }

    // 检查金钥匙
    const keyMesh = isl.keyMeshes.get(`${r},${c}`);
    if (keyMesh && keyMesh.visible) {
      keyMesh.visible = false;
      this.keysCollected += 1;
      isl.keysRemaining = Math.max(0, (isl.keysRemaining || 1) - 1);
      if (isl.keysRemaining === 0 && isl.exitRingMat) {
        isl.exitRingMat.color.setHex(0x38bdf8);
      }
      this.audio.playKeyPickup();
      const pos = this.cellToWorld(isl, r, c);
      this.spawnBurst(new THREE.Vector3(pos.x, this.stackCount * TILE_THICKNESS + 0.8, pos.z), 0xffd700, 14);
      if (this.cb.onKeyCollected) {
        this.cb.onKeyCollected(this.keysCollected, this.totalKeys);
      }
    }

    if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
  }

  enterBridgeOrFinish() {
    this.moveDir = null;
    this.bufferedDir = null;
    this.movingTo = null;

    const isl = this.islands[this.currentIslandIdx];
    const hasNext = this.currentIslandIdx < this.islands.length - 1;

    if (hasNext) {
      const totalSteps = Math.max(8, isl.def.bridgeCost || 12);
      this.state = 'bridging';
      const baseDur = Math.min(2.6, 0.95 + totalSteps * 0.024);
      this.bridgeState = {
        curve: isl.bridgeCurve,
        nextIslandIdx: this.currentIslandIdx + 1,
        progress: 0,
        duration: this.mode === 'speed' ? baseDur * 0.78 : baseDur,
        totalSteps,
        placedSteps: 0
      };
      // 过桥时欢呼举起双臂
      this.charRig.leftArmPivot.rotation.z = -2.4;
      this.charRig.rightArmPivot.rotation.z = 2.4;
    } else if (!this.isEndlessFamily()) {
      // 冲向终点阶梯与大宝箱！
      this.startFinishRun();
    }
  }

  startFinishRun() {
    this.state = 'finishing';
    const curve = new THREE.CatmullRomCurve3(this.finishCurvePoints);
    const totalSteps = this.levelData.finishSteps || 16;
    const chestRequired = this.levelData.chestRequiredStack || (totalSteps * 8);
    this.finishState = {
      curve,
      progress: 0,
      duration: 2.9,
      totalSteps,
      chestRequired,
      startFinishStack: this.stackCount,
      consumedSoFar: 0,
      lastStepIdx: -1,
      reachedChest: false
    };
    this.charRig.leftArmPivot.rotation.z = -2.6;
    this.charRig.rightArmPivot.rotation.z = 2.6;
    this.audio.playVictory(false);
  }

  // 无尽 / 竞速 / 步数挑战模式动态续接新岛并回收旧岛
  spawnNextEndlessIsland() {
    this.endlessCleared += 1;
    const prevIsl = this.islands[this.islands.length - 1];
    const difficultyTier = Math.floor(this.endlessCleared / 2);
    const size = difficultyTier >= 2 ? 9 : 7;
    const isSpeed = this.mode === 'speed';
    const isSteps = this.mode === 'steps';
    const newDef = generateProceduralIsland(this.endlessNextSeed, size, {
      braidRate: isSpeed ? 0.36 : Math.max(0.24, 0.34 - difficultyTier * 0.025),
      tilesPerCell: 2,
      bridgeRatio: isSpeed ? 0.66 : Math.min(0.80, 0.68 + difficultyTier * 0.03),
      stepBuffer: isSteps ? (this.endlessCleared >= 4 ? 0 : 1) : 2,
      hasKey: isSpeed ? false : (this.endlessCleared % 2 === 1),
      isLast: false
    });
    this.endlessNextSeed += 211;

    const gap = prevIsl?.def?.bridgeGap || 11.0;
    const depth = newDef.rows * CELL_SIZE;
    const centerZ = this.lastIslandEndZ - gap - depth * 0.5;
    const newIsl = this.buildIslandMesh(newDef, centerZ, this.islands.length);
    this.islands.push(newIsl);
    this.buildBridgeRailBetween(prevIsl, newIsl);
    this.populateCactiAround(this.lastIslandEndZ, centerZ - depth * 0.5 - 12);
    this.lastIslandEndZ = centerZ - depth * 0.5;

    // 回收身后 2 座之前的旧岛，确保无限跑图稳稳 60FPS
    const gcIdx = this.currentIslandIdx - 2;
    if (gcIdx >= 0 && this.islands[gcIdx]) {
      this.worldGroup.remove(this.islands[gcIdx].group);
      if (this.islands[gcIdx].railMesh) this.worldGroup.remove(this.islands[gcIdx].railMesh);
      this.islands[gcIdx] = null;
    }
  }

  triggerFallDeath(reasonText) {
    this.state = 'dying';
    this.audio.playFallDeath();
    this.shakeTimer = 0.45;
    this.shakeIntensity = 0.45;

    // 崩飞残余圆片特效
    this.spawnBurst(this.playerAnchor.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xfacc15, 18);

    this.deathState = {
      timer: 0,
      duration: 1.05,
      velY: 3.8,
      reason: reasonText
    };
  }

  spawnBurst(origin, colorHex, count = 14) {
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: Array.isArray(colorHex) ? colorHex[i % colorHex.length] : colorHex,
        roughness: 0.35
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.fxGroup.add(m);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.5 + Math.random() * 4.2;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        rotSpd: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45
      });
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);

    // 钥匙缓慢漂浮自转
    const tNow = performance.now() * 0.003;
    for (const isl of this.islands) {
      if (!isl) continue;
      for (const kMesh of isl.keyMeshes.values()) {
        if (kMesh.visible) {
          kMesh.rotation.y = tNow;
          kMesh.position.y = 0.55 + Math.sin(tNow * 1.5) * 0.1;
        }
      }
    }

    // 60 秒竞速模式精准倒计时（仅开跑后倒计时，ready 待命态不扣时）
    if (this.mode === 'speed' && (this.state === 'playing' || this.state === 'bridging')) {
      this.speedTimeLeft = Math.max(0, this.speedTimeLeft - clampedDt);
      if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
      if (this.speedTimeLeft <= 0) {
        this.state = 'ended';
        this.moveDir = null;
        this.movingTo = null;
        this.bridgeState = null;
        this.audio.playVictory(true);
        if (this.cb.onGameOver) {
          this.cb.onGameOver({
            mode: 'speed',
            levelNum: 1,
            maxStack: this.maxStackReached,
            endlessCleared: this.endlessCleared,
            isTimeUp: true,
            reason: `⏱️ 60秒竞速结束！你在1分钟内征服了 ${this.endlessCleared} 座岛！`
          });
        }
        return;
      }
    }

    if (this.state === 'playing') {
      this.updateMazeSlide(clampedDt);
    } else if (this.state === 'bridging') {
      this.updateBridging(clampedDt);
    } else if (this.state === 'finishing') {
      this.updateFinishing(clampedDt);
    } else if (this.state === 'celebrating') {
      this.updateCelebrating(clampedDt);
    } else if (this.state === 'dying') {
      this.updateDying(clampedDt);
    }

    this.updateParticles(clampedDt);
    this.updateFrogBounce(clampedDt);
    this.updateCamera(clampedDt);

    // 沙漠地面与太阳光跟随玩家 Z
    this.desertGround.position.z = this.playerAnchor.position.z - 20;
    this.dirLight.position.z = this.playerAnchor.position.z + 16;
    this.dirLight.target.position.set(this.playerAnchor.position.x, 0, this.playerAnchor.position.z);
    this.dirLight.target.updateMatrixWorld();
  }

  updateMazeSlide(dt) {
    if (!this.movingTo) return;
    const speed = this.mode === 'speed' ? 19.0 : 16.0; // 竞速模式提速更爽！
    this.movingTo.progress += dt * speed;

    if (this.movingTo.progress >= 1) {
      const isl = this.islands[this.currentIslandIdx];
      this.gridR = this.movingTo.r;
      this.gridC = this.movingTo.c;
      this.playerAnchor.position.set(this.movingTo.targetPos.x, 0, this.movingTo.targetPos.z);
      this.movingTo = null;

      this.markCellCollected(isl, this.gridR, this.gridC, true);

      // 踩到出口 E：如果本岛还有金钥匙没拿，先拦截提醒去拿钥匙，拿齐后才允许起飞上桥！
      if (this.gridR === isl.def.exit.r && this.gridC === isl.def.exit.c) {
        if ((isl.keysRemaining || 0) > 0) {
          this.moveDir = null;
          this.audio.playBump();
          if (this.cb.onToast) this.cb.onToast(`🔑 出口已锁定！请先拿到本岛剩余 ${isl.keysRemaining} 把金钥匙`);
          return;
        }
        this.enterBridgeOrFinish();
        return;
      }

      // 纯正冰面滑行规则：一直沿当前方向滑到撞墙停下，绝不在半路替玩家智能刹车
      this.stepToNextCell();
    } else {
      const p = this.movingTo.progress;
      this.playerAnchor.position.lerpVectors(this.movingTo.startPos, this.movingTo.targetPos, p);
    }
  }

  // 小跳蛙表情包灵魂：Q 弹挤压弹跳（Squash & Stretch）物理动画
  updateFrogBounce(dt) {
    if (!this.charRig || !this.charRig.sprite) return;
    const sp = this.charRig.sprite;
    const base = this.charRig.baseScale || 1.72;
    this.frogSquishTime += dt;

    if (this.state === 'dying') {
      // 坠崖时被风拉扁高速旋转
      sp.scale.set(base * 1.15 * this.frogFacing, base * 0.85, 1);
      sp.position.y = 0;
      return;
    }

    let sx = 1;
    let sy = 1;
    let hopY = 0;
    let tilt = 0;

    if (this.state === 'playing' && this.movingTo) {
      // 滑行中：每滑 1 格完成 1 次超 Q 弹压扁蓄力 -> 纵拉跃起 -> 落地压扁大饼！
      const p = this.movingTo.progress;
      const arch = Math.sin(p * Math.PI); // 0 -> 1 -> 0 抛物线腾空
      hopY = arch * 0.58;
      // 腾空最高点拉长瘦高，起跳和落地瞬间瞬间压扁鼓胖（表情包经典压缩弹跳感！）
      const stretch = Math.sin(p * Math.PI * 2 - Math.PI * 0.5); // -1(扁) -> +1(拉长) -> -1(扁)
      sx = 1 - stretch * 0.24;
      sy = 1 + stretch * 0.28;
      tilt = Math.cos(p * Math.PI) * 0.14 * this.frogFacing;
    } else if (this.state === 'bridging' || this.state === 'finishing') {
      // 过桥与终点冲刺：高频欢呼连跳！
      this.frogHopPhase += dt * 16.5;
      const s = Math.sin(this.frogHopPhase);
      const arch = Math.abs(s);
      hopY = arch * 0.62;
      const stretch = (arch - 0.35) * 1.1;
      sx = 1 - stretch * 0.24;
      sy = 1 + stretch * 0.28;
      tilt = s * 0.12;
    } else if (this.state === 'celebrating') {
      // 通关庆祝狂喜大跳：超高 Q 弹蹦跶 + 欢快摇摆！
      this.frogHopPhase += dt * 13.5;
      const s = Math.sin(this.frogHopPhase);
      const arch = Math.abs(s);
      hopY = arch * 0.92;
      const stretch = (arch - 0.3) * 1.25;
      sx = 1 - stretch * 0.26;
      sy = 1 + stretch * 0.32;
      tilt = Math.sin(this.frogHopPhase * 0.5) * 0.22;
    } else if (this.frogImpactTimer > 0) {
      // 撞墙瞬间：夸张的 duang~ 果冻压扁阻尼回弹！
      this.frogImpactTimer = Math.max(0, this.frogImpactTimer - dt);
      const t = 1 - this.frogImpactTimer / 0.34;
      const damp = Math.exp(-t * 5.2) * Math.cos(t * Math.PI * 3.5);
      sx = 1 + damp * 0.36;
      sy = 1 - damp * 0.32;
      hopY = Math.max(0, -damp) * 0.18;
    } else {
      // 待命/停靠呼吸态：呆萌表情包微微一扁一鼓
      const breath = Math.sin(this.frogSquishTime * 3.8);
      sx = 1 + breath * 0.07;
      sy = 1 - breath * 0.07;
      hopY = Math.max(0, -breath) * 0.05;
    }

    sp.scale.set(base * sx * this.frogFacing, base * sy, 1);
    sp.position.y = hopY;
    sp.material.rotation = tilt;
  }

  updateBridging(dt) {
    const b = this.bridgeState;
    if (!b) return;
    b.progress += dt / b.duration;
    const clampedP = Math.min(1, b.progress);
    const pos = b.curve.getPoint(clampedP);
    this.playerAnchor.position.set(pos.x, 0, pos.z);

    // 计算当前应铺设的石板数
    const shouldPlace = Math.floor(clampedP * b.totalSteps);
    while (b.placedSteps < shouldPlace) {
      if (this.stackCount <= 0) {
        // 完整版防坠崖应急护盾保命 1 次！
        if (this.hasStartShield && !this.shieldUsedThisRun) {
          this.shieldUsedThisRun = true;
          this.stackCount += CONFIG.SHIELD_RESCUE_TILES;
          this.audio.playShieldSave();
          this.spawnBurst(this.playerAnchor.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0x38bdf8, 16);
          if (this.cb.onToast) this.cb.onToast(`🛡️ 应急护盾生效！补发 +${CONFIG.SHIELD_RESCUE_TILES} 块金砖！`);
          this.updateStackVisual();
        } else {
          this.triggerFallDeath('过桥金砖耗尽，坠入沙漠深渊！');
          return;
        }
      }

      this.stackCount = Math.max(0, this.stackCount - 1);
      b.placedSteps++;
      const discT = Math.min(0.98, b.placedSteps / b.totalSteps);
      const discPos = b.curve.getPoint(discT);
      const disc = new THREE.Mesh(this.bridgeDiscGeo, this.bridgeDiscMat);
      disc.position.set(discPos.x, -0.05, discPos.z);
      disc.receiveShadow = true;
      this.worldGroup.add(disc);
      this.audio.playBridgePlace();
      this.updateStackVisual();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
    }

    if (b.progress >= 1) {
      // 顺利落地新岛！
      this.currentIslandIdx = b.nextIslandIdx;
      const newIsl = this.islands[this.currentIslandIdx];
      this.gridR = newIsl.def.start.r;
      this.gridC = newIsl.def.start.c;
      const landPos = this.cellToWorld(newIsl, this.gridR, this.gridC);
      this.playerAnchor.position.set(landPos.x, 0, landPos.z);
      this.charRig.leftArmPivot.rotation.z = 0;
      this.charRig.rightArmPivot.rotation.z = 0;

      this.state = 'playing';
      this.bridgeState = null;
      this.markCellCollected(newIsl, this.gridR, this.gridC, true);
      this.saveIslandSnapshot();

      if (this.isEndlessFamily()) {
        this.spawnNextEndlessIsland();
        if (this.mode === 'steps') {
          this.islandStepLimit = newIsl.def.stepLimit || 12;
          this.stepsLeft = this.islandStepLimit;
        }
        if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
      }
    }
  }

  updateFinishing(dt) {
    const f = this.finishState;
    if (!f) return;

    f.progress += dt / f.duration;
    const p = Math.min(1, f.progress);
    const pos = f.curve.getPoint(p);
    this.playerAnchor.position.set(pos.x, pos.y, pos.z);
    this.charRig.root.rotation.y = 0;

    const stepIdx = Math.floor(p * f.totalSteps);
    if (stepIdx > f.lastStepIdx && stepIdx < f.totalSteps) {
      f.lastStepIdx = stepIdx;
      const disc = new THREE.Mesh(this.bridgeDiscGeo, this.bridgeDiscMat);
      disc.position.set(pos.x, pos.y - 0.04, pos.z);
      this.worldGroup.add(disc);

      // 严格按照「本场全部理论到达砖块数 × 95%」精准均摊每级台阶的砖块消耗！
      const targetConsumed = Math.round(((stepIdx + 1) / f.totalSteps) * f.chestRequired);
      const stepCost = Math.max(1, targetConsumed - f.consumedSoFar);
      f.consumedSoFar = targetConsumed;

      if (this.stackCount > 0) {
        this.stackCount = Math.max(0, this.stackCount - stepCost);
        this.audio.playBridgePlace();
        this.updateStackVisual();
        if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
      }

      if (this.stackCount <= 0 && stepIdx >= 4 && f.startFinishStack < f.chestRequired) {
        const mult = Number((1.0 + Math.max(0, stepIdx - 4) * 0.1).toFixed(1));
        this.startCelebration(mult, false, Math.max(1, f.chestRequired - f.startFinishStack));
        return;
      }
    }

    if (p >= 1) {
      const maxMult = Number((1.0 + Math.max(1, f.totalSteps - 4) * 0.1 + 0.8).toFixed(1));
      this.startCelebration(maxMult, true, 0);
    }
  }

  // 进入 1.65 秒通关欢呼庆祝演出，演出结束后再弹出结算弹窗
  startCelebration(multiplier, reachedChest, missingForChest = 0) {
    this.state = 'celebrating';
    this.audio.playVictory(reachedChest);
    if (reachedChest) {
      this.shakeTimer = 0.28;
      this.shakeIntensity = 0.25;
    }

    const p = this.playerAnchor.position;
    this.spawnBurst(
      new THREE.Vector3(p.x, p.y + 1.4, p.z - (reachedChest ? 0.8 : 0)),
      [0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80, 0xc084fc],
      reachedChest ? 34 : 22
    );

    this.celebrateState = {
      timer: 0,
      duration: 1.65,
      burstCount: 1,
      multiplier,
      reachedChest,
      missingForChest
    };

    if (this.cb.onCelebrateStart) {
      this.cb.onCelebrateStart({ multiplier, reachedChest });
    }
  }

  updateCelebrating(dt) {
    const c = this.celebrateState;
    if (!c) return;
    c.timer += dt;

    // 宝箱盖平滑弹开动画
    if (c.reachedChest && this.chestLid) {
      const lidT = Math.min(1, c.timer / 0.35);
      const easeOut = 1 - Math.pow(1 - lidT, 3);
      this.chestLid.rotation.x = -1.45 * easeOut;
    }

    // 连续喷发多波金色金币与彩色纸屑礼花
    const p = this.playerAnchor.position;
    if (c.burstCount === 1 && c.timer >= 0.42) {
      c.burstCount = 2;
      this.spawnBurst(
        new THREE.Vector3(p.x, p.y + 1.5, p.z - (c.reachedChest ? 0.7 : 0)),
        [0xffd700, 0xfef08a, 0xfb7185, 0x38bdf8],
        24
      );
    } else if (c.burstCount === 2 && c.timer >= 0.92 && c.reachedChest) {
      c.burstCount = 3;
      this.spawnBurst(
        new THREE.Vector3(p.x, p.y + 1.7, p.z - 0.8),
        [0xffd700, 0x4ade80, 0xc084fc, 0xf59e0b],
        28
      );
    }

    if (c.timer >= c.duration) {
      const { multiplier, reachedChest, missingForChest } = c;
      this.celebrateState = null;
      this.completeVictory(multiplier, reachedChest, missingForChest);
    }
  }

  completeVictory(multiplier, reachedChest, missingForChest = 0) {
    this.state = 'ended';
    const totalPossible = Math.max(1, this.levelData.totalCollectibleTiles || 1);
    const collectPct = Math.min(100, Math.round((this.collectedMapTiles / totalPossible) * 100));
    const baseReward = Math.round(
      (this.maxStackReached * 2 + this.keysCollected * 45 + (reachedChest ? 180 : 0)) * multiplier * this.coinBonusMult
    ) + (this.bonusCoinsThisRun || 0);
    if (this.cb.onVictory) {
      this.cb.onVictory({
        mode: this.mode,
        levelNum: this.levelData.levelNum,
        maxStack: this.maxStackReached,
        keysCollected: this.keysCollected,
        totalKeys: this.totalKeys,
        collectPct,
        missingForChest,
        multiplier,
        reachedChest,
        coinsEarned: baseReward
      });
    }
  }

  updateDying(dt) {
    const d = this.deathState;
    if (!d) return;
    d.timer += dt;
    d.velY -= 22 * dt;
    this.playerAnchor.position.y += d.velY * dt;
    // 喜剧 180° 仰面翻滚坠落（含平面贴图高速自旋）
    this.charRig.root.rotation.x += dt * 7.5;
    this.charRig.root.rotation.z += dt * 4.2;
    if (this.charRig.sprite) {
      this.charRig.sprite.material.rotation += dt * 9.5;
    }

    if (d.timer >= d.duration) {
      this.state = 'ended';
      this.deathState = null;
      if (this.cb.onGameOver) {
        this.cb.onGameOver({
          mode: this.mode,
          levelNum: this.levelData.levelNum,
          maxStack: this.maxStackReached,
          endlessCleared: this.endlessCleared,
          reason: d.reason
        });
      }
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpd * dt;
      p.mesh.rotation.y += p.rotSpd * dt;
      const scale = Math.max(0.01, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }
  }

  computeCameraTargets() {
    const stackH = Math.min(260, this.stackCount) * TILE_THICKNESS;
    const p = this.playerAnchor.position;

    if (this.state === 'celebrating') {
      // 通关庆祝特写：电影感缓慢环绕拉近运镜！
      const ang = (this.celebrateState ? this.celebrateState.timer : 0) * 0.85;
      const radius = 8.4;
      return {
        camPos: new THREE.Vector3(p.x + Math.sin(ang) * radius, p.y + stackH + 4.8, p.z + Math.cos(ang) * radius),
        lookAt: new THREE.Vector3(p.x, p.y + stackH * 0.5 + 1.1, p.z - 0.6)
      };
    }

    if (this.state === 'finishing') {
      // 终点倍率坡冲刺：电影级追尾仰拍视角！
      return {
        camPos: new THREE.Vector3(p.x + 3.2, p.y + stackH + 6.5, p.z + 10.5),
        lookAt: new THREE.Vector3(p.x, p.y + stackH * 0.55 + 1.2, p.z - 5.5)
      };
    }

    const isl = this.islands[this.currentIslandIdx];
    const focusX = this.state === 'bridging' ? p.x : (isl ? 0 : p.x);
    const focusZ = this.state === 'bridging' ? p.z : (isl ? isl.centerZ : p.z);

    // 智能构图：相机与注视点同步跟随小跳蛙顶端，无论叠多高都不会把小跳蛙顶出屏幕！
    const extraY = stackH * 1.12;
    const extraZ = stackH * 0.72;
    return {
      camPos: new THREE.Vector3(focusX * 0.45, 13.5 + extraY, focusZ + 11.2 + extraZ),
      lookAt: new THREE.Vector3(focusX * 0.45, stackH * 0.62, focusZ - 0.6)
    };
  }

  snapCameraToPlayer() {
    const { camPos, lookAt } = this.computeCameraTargets();
    this.camera.position.copy(camPos);
    this.camera.lookAt(lookAt);
  }

  updateCamera(dt) {
    const { camPos, lookAt } = this.computeCameraTargets();
    const lerpAmt = 1 - Math.exp(-5.5 * dt);
    this.camera.position.lerp(camPos, lerpAmt);

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.lookAt(lookAt);
  }

  getHudSnapshot() {
    const islCount = this.islands.length;
    let islText = `${this.levelData?.title || 'LEVEL 1'} · ${Math.min(this.currentIslandIdx + 1, islCount)}/${islCount}岛`;
    if (this.mode === 'endless') islText = `无尽 · 第 ${this.endlessCleared + 1} 岛`;
    else if (this.mode === 'speed') islText = `竞速 · 第 ${this.endlessCleared + 1} 岛`;
    else if (this.mode === 'steps') islText = `步数 · 第 ${this.endlessCleared + 1} 岛`;
    return {
      title: islText,
      stackCount: Math.floor(this.stackCount),
      keysCollected: this.keysCollected,
      totalKeys: this.totalKeys,
      endlessCleared: this.endlessCleared,
      speedTimeLeft: this.speedTimeLeft,
      stepsLeft: this.stepsLeft,
      islandStepLimit: this.islandStepLimit,
      mode: this.mode,
      state: this.state
    };
  }

  onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  loop() {
    this.animFrameId = requestAnimationFrame(() => this.loop());
    const dt = this.clock.getDelta();
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
