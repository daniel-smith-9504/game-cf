import * as THREE from '../lib/three.module.min.js';
import { CONFIG } from './config.js?v=1.6.0';

const charTextureCache = new Map();
const coinMaterialCache = new Map();
const textureLoader = new THREE.TextureLoader();

// 为 28 款小跳蛙皮肤按需加载高清透明 PNG 并合成脚底柔和接触投影
export function getCharacterTexture(skin) {
  if (charTextureCache.has(skin.stage)) {
    return charTextureCache.get(skin.stage);
  }

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  charTextureCache.set(skin.stage, tex);

  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, 320, 320);
    // 脚底柔和接触投影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(160, 304, 78, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 原汁原味绘制透明抠图小跳蛙皮肤
    ctx.drawImage(img, 0, 0, 320, 320);
    tex.needsUpdate = true;
  };
  img.src = `${skin.imageUrl}?v=1.1.0`;

  return tex;
}

// 用高清小跳蛙 2D 平面贴图立牌（脚底锚点，完美支持表情包 Q 弹压扁弹跳！）
export function buildCharacterRig(stageIndex = 0) {
  const skin = CONFIG.SKINS[Math.max(0, Math.min(CONFIG.SKINS.length - 1, stageIndex))];
  const root = new THREE.Group();

  const tex = getCharacterTexture(skin);
  const spriteMat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.center.set(0.5, 0.04);
  const baseScale = 1.76;
  sprite.scale.set(baseScale, baseScale, 1);
  sprite.position.set(0, 0, 0);
  root.add(sprite);

  const dummy = () => new THREE.Group();
  return {
    root,
    sprite,
    baseScale,
    facingSign: 1,
    leftLeg: dummy(),
    rightLeg: dummy(),
    leftArmPivot: dummy(),
    rightArmPivot: dummy(),
    headGroup: dummy(),
    skin
  };
}

// 为不同皮肤创建独特的堆叠砖块纹理（凹纹金圆片 / 麻将 / 硬币 / 霓虹块等）
export function createTileTexture(skin) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const mainHex = '#' + skin.tileColor.toString(16).padStart(6, '0');
  const rimHex = '#' + skin.tileRimColor.toString(16).padStart(6, '0');

  ctx.fillStyle = mainHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = rimHex;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = rimHex;
  if (skin.tileShape === 'mahjong') {
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('發', 64, 68);
  } else if (skin.tileShape === 'bcoin') {
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('B', 64, 68);
  } else if (skin.tileShape === 'wood') {
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('功德', 64, 66);
  } else if (skin.tileShape === 'ingot') {
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', 64, 66);
  } else {
    ctx.beginPath();
    ctx.arc(64, 64, 14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(ang) * 32, 64 + Math.sin(ang) * 32, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 为独立硬币外观创建 3D 圆柱材质组 [侧面, 顶面, 底面]，支持 PNG 高清贴图
export function getCoinSkinMaterial(coinId = 0) {
  const safeId = Math.max(0, Math.min(CONFIG.COIN_SKINS.length - 1, coinId));
  if (coinMaterialCache.has(safeId)) {
    return coinMaterialCache.get(safeId);
  }

  const coin = CONFIG.COIN_SKINS[safeId];
  let topTex;
  if (coin.imageUrl) {
    topTex = textureLoader.load(`${coin.imageUrl}?v=1.2.0`);
    topTex.colorSpace = THREE.SRGBColorSpace;
  } else {
    topTex = createTileTexture(coin);
  }

  const sideMat = new THREE.MeshStandardMaterial({
    color: coin.sideColor || coin.tileRimColor || 0xd98a00,
    roughness: 0.35,
    metalness: 0.1
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.32,
    metalness: 0.06
  });

  const mats = [sideMat, topMat, sideMat];
  coinMaterialCache.set(safeId, mats);
  return mats;
}

// 银灰色带孔齿轮石板桥贴图（1:1 复刻视频过桥石板）
export function createBridgeDiscTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c8ced6';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#7e8794';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#474f5b';
  ctx.beginPath();
  ctx.arc(64, 64, 18, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(ang) * 36, 64 + Math.sin(ang) * 36, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
