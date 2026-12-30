/* ==========================================================================
   sprites.js · 粗描边糖果卡通矢量 Canvas 绘师（精准还原 4 大角色形象）
   顺序与形象严格对应：
     0: 奶娃   —— 极简一体成型奶黄色梨形胖肚显眼包（拍肚皮 / 捧腹大笑）
     1: Doro   —— 粉毛玫瑰发髻紫色蝴蝶结四脚白身粉狗（抱橘子 / 坐UFO）
     2: 咕嘎   —— 黑白企鹅连体帽少女（帽顶黄企鹅嘴 / 黑直齐刘海 / 红拳套 / 薯条）
     3: 大肥鱼 —— 钴蓝长发鲸耳蕾丝女仆娘（卷呆毛 / 吃白饭大碗 / 吐泡泡）
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});
  const INK = '#3E2314';

  // ============== 32 张高清透明 PNG 精灵 + 5 主将立绘预加载与缓存 ==============
  const imgCache = {};
  function getSpriteImg(heroId, kind, idx) {
    const key = `${heroId}_${kind}_${idx}`;
    if (imgCache[key]) return imgCache[key];
    const img = new Image();
    img.src = `./assets/sprites/${key}.png`;
    imgCache[key] = img;
    return img;
  }

  function getTachieImg(heroId) {
    const key = `tachie_${heroId}`;
    if (imgCache[key]) return imgCache[key];
    const img = new Image();
    img.src = `./assets/tachie/${heroId}_tachie.png`;
    imgCache[key] = img;
    return img;
  }

  function getEnemyImg(spriteKey) {
    const key = `enemy_${spriteKey}`;
    if (imgCache[key]) return imgCache[key];
    const img = new Image();
    img.src = `./assets/enemies/${spriteKey}.png`;
    imgCache[key] = img;
    return img;
  }

  function preloadHeroSprites(heroId) {
    if (!heroId) return;
    const h = G.HEROES && G.HEROES.find(x => x.id === heroId);
    if (!h) return;
    // 预载当前主将（含合体双子）的 4 种无边框棋盘表情包 + 战斗进化形态全身图
    (h.boardTiles || []).forEach(bt => {
      if (bt.sprite != null) getSpriteImg(bt.spriteHero || heroId, 'full', bt.sprite);
    });
    const cs = h.combatSprites || { 1: 0, 2: 1, 3: 3 };
    [cs[1], cs[2], cs['2alt'], cs[3], cs.apex].forEach(idx => {
      if (idx != null) getSpriteImg(heroId, 'full', idx);
    });
    if (heroId === 'doroguga') {
      [0, 3, 5].forEach(i => getSpriteImg('doro', 'full', i));
      [0, 1, 3].forEach(i => getSpriteImg('guga', 'full', i));
    }
  }

  function preloadAllSprites() {
    const heroId = (G.Storage && G.Storage.data && G.Storage.data.selectedHero) || 'naiwa';
    preloadHeroSprites(heroId);
    // 温和预载首页动态小视频展示的 5 主角（含咕嘎×Doro合体双子）全身形态与立绘剪影
    setTimeout(() => {
      [['naiwa',0],['naiwa',1],['naiwa',2],['naiwa',5],['naiwa',6],
       ['doro',0],['doro',1],['doro',2],['doro',3],['doro',5],
       ['guga',0],['guga',1],['guga',3],
       ['fatfish',0],['fatfish',3],['fatfish',5],
       ['doroguga',0],['doroguga',1]].forEach(([id, idx]) => {
        getSpriteImg(id, 'full', idx);
      });
      ['naiwa', 'doro', 'guga', 'fatfish', 'doroguga'].forEach(id => getTachieImg(id));
      ['hajimi_cat', 'capybara_chill', 'fries_seagull', 'router_502'].forEach(k => getEnemyImg(k));
    }, 240);
  }
  setTimeout(preloadAllSprites, 80);

  function isReady(img) {
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  // ============== 高性能离屏精灵缓存（彻底消灭 512x512 实时缩采样 & 逐帧 ctx.filter GPU 瓶颈） ==============
  const mipCache = {};
  const tintCache = {};

  function getFastSprite(img, cacheKey, maxDim = 160) {
    if (!isReady(img)) return null;
    if (img.naturalWidth <= maxDim && img.naturalHeight <= maxDim) return img;
    const mk = `${cacheKey}_${maxDim}`;
    if (mipCache[mk]) return mipCache[mk];
    try {
      const ratio = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight);
      const cw = Math.max(16, Math.round(img.naturalWidth * ratio));
      const ch = Math.max(16, Math.round(img.naturalHeight * ratio));
      const c = global.document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.drawImage(img, 0, 0, cw, ch);
      mipCache[mk] = c;
      return c;
    } catch (e) {
      return img;
    }
  }

  function getTintedSprite(img, cacheKey, rgbaColor, maxDim = 144) {
    if (!isReady(img)) return null;
    const tk = `${cacheKey}_${rgbaColor}_${maxDim}`;
    if (tintCache[tk]) return tintCache[tk];
    try {
      const base = getFastSprite(img, cacheKey, maxDim) || img;
      const cw = base.width || base.naturalWidth;
      const ch = base.height || base.naturalHeight;
      const c = global.document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d');
      g.drawImage(base, 0, 0, cw, ch);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = rgbaColor;
      g.fillRect(0, 0, cw, ch);
      g.globalCompositeOperation = 'source-over';
      tintCache[tk] = c;
      return c;
    } catch (e) {
      return img;
    }
  }

  // 按原图自然宽高比居中 contain 绘制（彻底杜绝任何非正方形贴图拉伸/压扁变形！）
  function drawContain(ctx, img, cx, cy, maxW, maxH) {
    const sw = img.naturalWidth || img.width || 1;
    const sh = img.naturalHeight || img.height || 1;
    const sc = Math.min(maxW / sw, maxH / sh);
    const dw = sw * sc;
    const dh = sh * sc;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawCrown(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#FFD43B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-size, size * 0.5);
    ctx.lineTo(-size, -size * 0.35);
    ctx.lineTo(-size * 0.38, size * 0.05);
    ctx.lineTo(0, -size * 0.62);
    ctx.lineTo(size * 0.38, size * 0.05);
    ctx.lineTo(size, -size * 0.35);
    ctx.lineTo(size, size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ============== 绘制四大网红表情包角色（精准还原参考图特征） ==============
  function drawMemeFace(ctx, heroIdx, r, tier = 1, t = 0, isDark = false, prop = null) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const lw = Math.max(1.8, r * 0.12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;

    if (heroIdx === 0) {
      // ============================================================
      // 1. 【奶娃】：极简一体成型奶黄色梨形身材 + 大圆浅黄肚皮 + 拍肚小短手
      // ============================================================
      const bodyGrad = ctx.createLinearGradient(0, -r * 0.9, 0, r * 0.9);
      bodyGrad.addColorStop(0, isDark ? '#CA8A04' : '#FFE066');
      bodyGrad.addColorStop(0.55, isDark ? '#A16207' : '#F5BA2E');
      bodyGrad.addColorStop(1, isDark ? '#713F12' : '#DF9A18');

      // 梨形一体成型圆润轮廓（头小圆润、肚子鼓鼓）
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.94);
      ctx.bezierCurveTo(r * 0.56, -r * 0.92, r * 0.72, -r * 0.28, r * 0.86, r * 0.22);
      ctx.bezierCurveTo(r * 0.94, r * 0.68, r * 0.58, r * 0.92, 0, r * 0.92);
      ctx.bezierCurveTo(-r * 0.58, r * 0.92, -r * 0.94, r * 0.68, -r * 0.86, r * 0.22);
      ctx.bezierCurveTo(-r * 0.72, -r * 0.28, -r * 0.56, -r * 0.92, 0, -r * 0.94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 浅奶黄色圆鼓鼓肚皮
      ctx.fillStyle = isDark ? '#FDE68A' : '#FFF3C4';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.34, r * 0.56, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      // 两只小短手捧/拍在圆肚皮两侧
      ctx.fillStyle = isDark ? '#B45309' : '#EEAD24';
      ctx.beginPath();
      ctx.ellipse(-r * 0.52, r * 0.36, r * 0.24, r * 0.14, 0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.52, r * 0.36, r * 0.24, r * 0.14, -0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 面部：大笑形态（prop==='laugh' 或 2/3阶）vs 经典极简淡定微笑
      const isLaughing = prop === 'laugh' || tier >= 2;
      if (isLaughing) {
        // 捧腹大笑弯月眯眼 + 魔性张大嘴露牙
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.8, r * 0.11);
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.44, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 0.28, -r * 0.44, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();

        // 张大狂笑嘴
        ctx.fillStyle = '#5B111C';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.12, r * 0.32, r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 一排小白牙 + 粉舌头
        ctx.fillStyle = '#FFF';
        ctx.fillRect(-r * 0.22, -r * 0.30, r * 0.44, r * 0.11);
        ctx.fillStyle = '#FF6B81';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.02, r * 0.18, r * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 经典宽距蓝灰萌眼 + 一字淡定微弯嘴（完美还原图1！）
        ctx.fillStyle = '#2B3A42';
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.46, r * 0.13, 0, Math.PI * 2);
        ctx.arc(r * 0.32, -r * 0.46, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.46, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.32, -r * 0.46, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.50, r * 0.045, 0, Math.PI * 2);
        ctx.arc(r * 0.29, -r * 0.50, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
        // 淡淡的极简抿嘴笑
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.5, r * 0.09);
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, -r * 0.20);
        ctx.quadraticCurveTo(0, -r * 0.09, r * 0.22, -r * 0.20);
        ctx.stroke();
      }

      if (tier >= 3) {
        drawCrown(ctx, 0, -r * 0.98, r * 0.44);
      }
    } else if (heroIdx === 1) {
      // ============================================================
      // 2. 【Doro】：粉毛妹妹头 + 右侧标志玫瑰发髻＆紫蝴蝶结 + 白胖四脚粉狗身
      // ============================================================
      const hair = isDark ? '#9D174D' : '#FF9AC6';
      const hairShadow = isDark ? '#701A75' : '#F472B6';
      const bow = isDark ? '#A855F7' : '#C4B5FD';

      // 下方标志性白胖四脚粉狗身体与两只小短腿（若为2阶则坐进UFO飞船！）
      if (tier === 2 || prop === 'ufo') {
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.58, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#818CF8';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.48, r * 0.58, r * 0.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        roundRectPath(ctx, -r * 0.58, r * 0.24, r * 1.16, r * 0.58, r * 0.28);
        ctx.fill(); ctx.stroke();
        // 两只小短腿
        ctx.beginPath();
        ctx.ellipse(-r * 0.36, r * 0.78, r * 0.16, r * 0.15, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.36, r * 0.78, r * 0.16, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }

      // 后层蓬松粉色长发
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 右侧标志性粉色螺旋玫瑰发髻 + 淡紫蝴蝶结（参考图2灵魂特征！）
      ctx.fillStyle = hairShadow;
      ctx.beginPath();
      ctx.arc(r * 0.68, -r * 0.36, r * 0.30, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // 玫瑰螺旋纹
      ctx.strokeStyle = '#FFF0F6';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.arc(r * 0.68, -r * 0.36, r * 0.15, 0, Math.PI * 1.6);
      ctx.stroke();
      // 淡紫色小蝴蝶结
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.85;
      ctx.fillStyle = bow;
      ctx.beginPath();
      ctx.ellipse(r * 0.78, -r * 0.04, r * 0.22, r * 0.13, 0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 白皙圆润小脸
      ctx.fillStyle = isDark ? '#FCE7F3' : '#FFF5F8';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.04, r * 0.56, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 粉毛中分碎刘海
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.20);
      ctx.quadraticCurveTo(-r * 0.45, -r * 0.78, 0, -r * 0.74);
      ctx.quadraticCurveTo(r * 0.48, -r * 0.76, r * 0.62, -r * 0.18);
      ctx.lineTo(r * 0.32, -r * 0.12);
      ctx.lineTo(r * 0.14, -r * 0.34);
      ctx.lineTo(0, -r * 0.12);
      ctx.lineTo(-r * 0.16, -r * 0.34);
      ctx.lineTo(-r * 0.34, -r * 0.12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 大大的蓝紫色呆萌/屑脸瞳孔
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.23, -r * 0.02, r * 0.15, r * 0.16, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.23, -r * 0.02, r * 0.15, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDark ? '#E11D48' : '#6366F1';
      ctx.beginPath();
      ctx.arc(-r * 0.23, 0, r * 0.10, 0, Math.PI * 2);
      ctx.arc(r * 0.23, 0, r * 0.10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.27, -r * 0.05, r * 0.045, 0, Math.PI * 2);
      ctx.arc(r * 0.19, -r * 0.05, r * 0.045, 0, Math.PI * 2);
      ctx.fill();

      // 腮红与经典 Doro 小呆嘴
      ctx.fillStyle = 'rgba(255, 107, 157, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.38, r * 0.14, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.38, r * 0.14, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF85A1';
      ctx.beginPath();
      ctx.arc(0, r * 0.18, r * 0.09, 0, Math.PI);
      ctx.fill(); ctx.stroke();

      if (tier >= 3) {
        drawCrown(ctx, 0, -r * 0.90, r * 0.45);
      }
    } else if (heroIdx === 2) {
      // ============================================================
      // 3. 【咕嘎】：黑白企鹅连体服少女（帽顶黄企鹅嘴＆黑豆眼 + 黑直齐刘海萌妹！）
      // ============================================================
      const hood = isDark ? '#111827' : '#262C38';
      const hair = '#2A221E';

      // 企鹅连体服左右小黑翅膀
      ctx.fillStyle = hood;
      ctx.beginPath();
      ctx.ellipse(-r * 0.84, r * 0.36, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.84, r * 0.36, r * 0.24, r * 0.14, 0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 企鹅胖胖连体身体 + 白色圆肚皮 + 小橙脚丫
      ctx.fillStyle = hood;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.45, r * 0.68, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.50, r * 0.46, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.ellipse(-r * 0.30, r * 0.86, r * 0.18, r * 0.10, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.30, r * 0.86, r * 0.18, r * 0.10, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 圆滚滚黑色企鹅帽头套
      ctx.fillStyle = hood;
      ctx.beginPath();
      ctx.arc(0, -r * 0.14, r * 0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 帽顶核心标志：黄色三角形企鹅小嘴 + 两侧企鹅豆豆眼！（图3一眼辨识灵魂！）
      ctx.fillStyle = '#FFBE2E';
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.54);
      ctx.lineTo(0, -r * 0.76);
      ctx.lineTo(r * 0.22, -r * 0.54);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.64, r * 0.08, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.64, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-r * 0.31, -r * 0.64, r * 0.045, 0, Math.PI * 2);
      ctx.arc(r * 0.31, -r * 0.64, r * 0.045, 0, Math.PI * 2);
      ctx.fill();

      // 帽口里露出的可爱二次元少女小脸
      ctx.fillStyle = '#FFEFE6';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.04, r * 0.54, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 少女黑褐色齐刘海 + 两侧发鬓 + 小发夹
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -r * 0.16, r * 0.54, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineTo(r * 0.52, r * 0.08);
      ctx.lineTo(r * 0.38, -r * 0.14);
      ctx.lineTo(-r * 0.38, -r * 0.14);
      ctx.lineTo(-r * 0.52, r * 0.08);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 侧边小小青色发卡
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.24); ctx.lineTo(-r * 0.28, -r * 0.20);
      ctx.stroke();

      // 闪亮琥珀/蓝灰二次元大眼睛 + 元气开心张嘴
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.8;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, 0.01 * r, r * 0.14, r * 0.15, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.22, 0.01 * r, r * 0.14, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDark ? '#EF4444' : '#64748B';
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0.03 * r, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.22, 0.03 * r, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -0.02 * r, r * 0.04, 0, Math.PI * 2);
      ctx.arc(r * 0.19, -0.02 * r, r * 0.04, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF758F';
      ctx.beginPath();
      ctx.arc(0, r * 0.20, r * 0.11, 0, Math.PI);
      ctx.fill(); ctx.stroke();

      // 2阶/拳套形态：标志性超大红色拳击手套！（参考图3顶流名场面！）
      if (tier >= 2 || prop === 'boxing') {
        ctx.fillStyle = '#E53935';
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(-r * 0.82, r * 0.16, r * 0.28, 0, Math.PI * 2);
        ctx.arc(r * 0.82, r * 0.16, r * 0.28, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(-r * 0.88, r * 0.08, r * 0.09, 0, Math.PI * 2);
        ctx.arc(r * 0.76, r * 0.08, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      if (tier >= 3) {
        drawCrown(ctx, 0, -r * 0.96, r * 0.45);
      }
    } else {
      // ============================================================
      // 4. 【大肥鱼】：钴蓝长发 + 卷翘呆毛 + 白色蕾丝女仆头饰 + 蓝鲸鱼鳍耳 + 女仆装！
      // ============================================================
      const hair = isDark ? '#1E3A8A' : '#3B6EE8';
      const hairDeep = isDark ? '#172554' : '#254BB5';

      // 标志性两侧深蓝小鲸鱼鳍耳朵（参考图4灵魂特征！）
      ctx.fillStyle = hairDeep;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.34);
      ctx.quadraticCurveTo(-r * 1.05, -r * 0.50, -r * 0.94, -r * 0.04);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.02, -r * 0.54, -r * 0.14);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(r * 0.56, -r * 0.34);
      ctx.quadraticCurveTo(r * 1.05, -r * 0.50, r * 0.94, -r * 0.04);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.02, r * 0.54, -r * 0.14);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 深蓝女仆裙领口 + 白色蕾丝围裙
      ctx.fillStyle = '#1E293B';
      roundRectPath(ctx, -r * 0.52, r * 0.36, r * 1.04, r * 0.50, r * 0.22);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, r * 0.42);
      ctx.lineTo(r * 0.28, r * 0.42);
      ctx.lineTo(r * 0.18, r * 0.84);
      ctx.lineTo(-r * 0.18, r * 0.84);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 蓬松钴蓝色长发后轮廓
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 0.74, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 头顶标志性白色波浪蕾丝女仆发带！
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        ctx.arc(i * r * 0.16, -r * 0.64 + Math.abs(i) * r * 0.04, r * 0.15, 0, Math.PI * 2);
      }
      ctx.fill(); ctx.stroke();

      // 头顶灵魂大卷毛呆毛 (Ahoge)
      ctx.strokeStyle = hair;
      ctx.lineWidth = Math.max(2.6, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.bezierCurveTo(-r * 0.24, -r * 1.12, r * 0.38, -r * 1.15, r * 0.32, -r * 0.82);
      ctx.stroke();

      // 白嫩萌妹小脸
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.fillStyle = '#FFF4EE';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.02, r * 0.56, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 蓝色碎发刘海
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -r * 0.10, r * 0.58, Math.PI * 1.04, Math.PI * 1.96);
      ctx.lineTo(r * 0.46, r * 0.06);
      ctx.lineTo(r * 0.22, -r * 0.18);
      ctx.lineTo(0, r * 0.02);
      ctx.lineTo(-r * 0.22, -r * 0.18);
      ctx.lineTo(-r * 0.46, r * 0.06);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 闪亮海洋蓝大眼睛 + 软萌小嘴
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.23, r * 0.06, r * 0.15, r * 0.16, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.23, r * 0.06, r * 0.15, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDark ? '#FACC15' : '#2563EB';
      ctx.beginPath();
      ctx.arc(-r * 0.23, r * 0.08, r * 0.10, 0, Math.PI * 2);
      ctx.arc(r * 0.23, r * 0.08, r * 0.10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.27, r * 0.02, r * 0.045, 0, Math.PI * 2);
      ctx.arc(r * 0.19, r * 0.02, r * 0.045, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 120, 150, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.39, r * 0.20, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.39, r * 0.20, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.arc(0, r * 0.24, r * 0.10, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // 2阶/吃白饭形态：高举满满一大碗白米饭！（图4“理直气壮吃白饭”灵魂梗！）
      if (tier >= 2 || prop === 'rice') {
        ctx.save();
        ctx.translate(r * 0.62, r * 0.36);
        // 堆成小山的白米饭
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.5, lw * 0.8);
        ctx.beginPath();
        ctx.arc(0, -r * 0.04, r * 0.32, Math.PI, 0);
        ctx.fill(); ctx.stroke();
        // 蓝边小饭碗
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.arc(0, -r * 0.04, r * 0.34, 0, Math.PI);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (tier >= 3) {
        drawCrown(ctx, 0, -r * 0.96, r * 0.45);
      }
    }

    ctx.restore();
  }

  // ============== 方案2：根据 4 种情绪/梗道具绘制专属梗配饰 ==============
  function drawMoodProp(ctx, prop, r) {
    if (!prop || prop === 'smug' || prop === 'belly' || prop === 'laugh' || prop === 'boxing' || prop === 'rice' || prop === 'ufo') {
      return; // 这些情绪已深度融入角色本体绘制中
    }
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, r * 0.10);

    if (prop === 'pat') {
      // 奶娃被摸头梗（一只卡通小手按在圆脑门上）
      ctx.fillStyle = '#FFD8B8';
      roundRectPath(ctx, -r * 0.50, -r * 1.05, r * 0.95, r * 0.30, r * 0.14);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'split' || prop === 'dance') {
      ctx.fillStyle = '#FFE46B';
      ctx.beginPath();
      ctx.arc(r * 0.64, -r * 0.62, r * 0.22, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'orange') {
      // 抱“哦润吉”大橘子
      ctx.fillStyle = '#FF922B';
      ctx.beginPath();
      ctx.arc(r * 0.56, r * 0.38, r * 0.34, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#51CF66';
      ctx.beginPath();
      ctx.ellipse(r * 0.64, r * 0.06, r * 0.18, r * 0.09, -0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'box') {
      ctx.fillStyle = '#D9A066';
      roundRectPath(ctx, r * 0.34, r * 0.18, r * 0.56, r * 0.46, 3);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'fries') {
      // 咕嘎吃薯条！
      ctx.fillStyle = '#FFD43B';
      ctx.fillRect(r * 0.44, r * 0.06, r * 0.10, r * 0.34);
      ctx.fillRect(r * 0.58, r * 0.00, r * 0.10, r * 0.40);
      ctx.fillRect(r * 0.72, r * 0.08, r * 0.10, r * 0.32);
      ctx.fillStyle = '#EF4444';
      roundRectPath(ctx, r * 0.38, r * 0.28, r * 0.50, r * 0.42, 4);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'cookie') {
      ctx.fillStyle = '#D99B52';
      ctx.beginPath();
      ctx.arc(r * 0.60, r * 0.38, r * 0.28, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4A2C16';
      ctx.beginPath();
      ctx.arc(r * 0.52, r * 0.34, r * 0.06, 0, Math.PI * 2);
      ctx.arc(r * 0.68, r * 0.44, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop === 'token') {
      ctx.fillStyle = '#FFD43B';
      ctx.beginPath();
      ctx.moveTo(r * 0.62, -r * 0.88);
      ctx.lineTo(r * 0.38, -r * 0.46);
      ctx.lineTo(r * 0.56, -r * 0.46);
      ctx.lineTo(r * 0.42, -r * 0.10);
      ctx.lineTo(r * 0.82, -r * 0.56);
      ctx.lineTo(r * 0.62, -r * 0.56);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (prop === 'bubble') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.82)';
      ctx.strokeStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(r * 0.64, -r * 0.50, r * 0.24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.64, -r * 0.40, r * 0.16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (prop === 'pot') {
      ctx.fillStyle = '#CBD5E1';
      roundRectPath(ctx, r * 0.36, r * 0.24, r * 0.54, r * 0.42, 5);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ============== 预渲染四色高辨识 Q 弹果冻方块缓存（零每帧渐变分配，手机端稳 60fps！） ==============
  const jellyTileCache = {};
  const JELLY_PALETTES = [
    // 0: 罗兰蓝紫果冻（255° · 与红/黄/绿超大色差）
    { top: 'rgba(218, 204, 255, 0.92)', mid: 'rgba(146, 114, 255, 0.86)', bot: 'rgba(92, 56, 232, 0.92)', lip: '#4322B0', stroke: '#351896', inner: 'rgba(242, 236, 255, 0.84)' },
    // 1: 柠檬金黄果冻（52° · 高亮纯黄）
    { top: 'rgba(255, 252, 186, 0.92)', mid: 'rgba(255, 224, 64, 0.86)',  bot: 'rgba(236, 168, 8, 0.92)',  lip: '#B36B00', stroke: '#995700', inner: 'rgba(255, 254, 228, 0.86)' },
    // 2: 番茄正红果冻（3° · 鲜明正红，彻底替代易与绿混淆的浅蓝）
    { top: 'rgba(255, 194, 194, 0.92)', mid: 'rgba(255, 96, 96, 0.86)',   bot: 'rgba(220, 38, 38, 0.92)',  lip: '#991B1B', stroke: '#7F1D1D', inner: 'rgba(255, 236, 236, 0.82)' },
    // 3: 苹果翠绿果冻（132° · 纯正翠绿）
    { top: 'rgba(194, 252, 206, 0.92)', mid: 'rgba(78, 220, 110, 0.86)',  bot: 'rgba(28, 168, 66, 0.92)',  lip: '#126B2C', stroke: '#0D5723', inner: 'rgba(234, 255, 238, 0.84)' }
  ];

  function getJellyTileCanvas(typeIdx, isRainbow) {
    const key = isRainbow ? 'rainbow' : String(typeIdx & 3);
    if (jellyTileCache[key]) return jellyTileCache[key];
    try {
      const S = 128;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const g = c.getContext('2d');
      const pad = 6;
      const w = S - pad * 2;
      const h = S - pad * 2;
      const rad = 26;
      const lipH = 10;

      if (isRainbow) {
        // 五消彩虹星专用晶透水晶果冻座
        roundRectPath(g, pad, pad + 3, w, h - 3, rad);
        g.fillStyle = 'rgba(132, 94, 247, 0.72)';
        g.fill();
        roundRectPath(g, pad, pad, w, h - lipH + 2, rad);
        const rg = g.createLinearGradient(pad, pad, pad + w, pad + h);
        rg.addColorStop(0, 'rgba(255, 248, 200, 0.92)');
        rg.addColorStop(0.35, 'rgba(255, 168, 214, 0.86)');
        rg.addColorStop(0.7, 'rgba(128, 216, 255, 0.86)');
        rg.addColorStop(1, 'rgba(182, 250, 172, 0.90)');
        g.fillStyle = rg;
        g.fill();
        g.lineWidth = 4.2;
        g.strokeStyle = '#6741D9';
        g.stroke();
      } else {
        const pal = JELLY_PALETTES[typeIdx & 3] || JELLY_PALETTES[0];

        // 1. 底部立体 Q 弹果冻厚底与柔和投影
        roundRectPath(g, pad, pad + 5, w, h - 4, rad);
        g.fillStyle = pal.lip;
        g.fill();
        g.lineWidth = 4.2;
        g.strokeStyle = pal.stroke;
        g.stroke();

        // 2. 果冻主体半透糖果渐变
        roundRectPath(g, pad, pad, w, h - lipH + 3, rad);
        const grad = g.createLinearGradient(0, pad, 0, pad + h - lipH + 3);
        grad.addColorStop(0, pal.top);
        grad.addColorStop(0.52, pal.mid);
        grad.addColorStop(1, pal.bot);
        g.fillStyle = grad;
        g.fill();

        // 3. 内侧亮边（晶莹通透感）
        roundRectPath(g, pad + 4, pad + 4, w - 8, h - lipH - 5, rad - 4);
        g.lineWidth = 3;
        g.strokeStyle = pal.inner;
        g.stroke();

        // 4. 顶部外描边
        roundRectPath(g, pad, pad, w, h - lipH + 3, rad);
        g.lineWidth = 4;
        g.strokeStyle = pal.stroke;
        g.stroke();

        // 5. 顶部糖果果冻高光月牙 + 晶莹圆点
        g.save();
        g.fillStyle = 'rgba(255, 255, 255, 0.72)';
        g.beginPath();
        g.ellipse(pad + w * 0.34, pad + 14, w * 0.23, 6.5, -0.14, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(pad + w * 0.68, pad + 13, 4.2, 0, Math.PI * 2);
        g.fill();
        // 底部柔和反光弧
        g.fillStyle = 'rgba(255, 255, 255, 0.34)';
        g.beginPath();
        g.ellipse(S * 0.5, pad + h - lipH - 7, w * 0.28, 4.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      jellyTileCache[key] = c;
      return c;
    } catch (e) {
      return null;
    }
  }

  // ============== 绘制消消乐棋盘单个棋子（四色 Q 弹果冻方块 + 高辨识选中态 + 主将表情包！） ==============
  function drawTile(ctx, size, cell, time, opts = {}) {
    const activeHeroIdx = opts.mainHeroIdx != null ? opts.mainHeroIdx : 0;
    const activeHero = G.HEROES[activeHeroIdx] || G.HEROES[0];
    const tileMeta = (activeHero.boardTiles && activeHero.boardTiles[cell.type]) || { sprite: cell.type, prop: 'smug' };
    const half = size / 2;
    const cw = opts.cellW || size;
    const ch = opts.cellH || size;
    const jw = cw * 0.92;
    const jh = ch * 0.92;
    const jRad = Math.max(8, Math.min(jw, jh) * 0.22);

    ctx.save();

    // 1. 先绘制四色 Q 弹糖果果冻方块底座（粉/黄/蓝/绿一目了然，同时微透露出背后主将水墨立绘！）
    const jellyCanvas = getJellyTileCanvas(cell.type, cell.special === 'rainbow');
    if (jellyCanvas) {
      ctx.drawImage(jellyCanvas, -jw / 2, -jh / 2, jw, jh);
    } else {
      const col = (G.TILE_COLORS && G.TILE_COLORS[cell.type]) ? G.TILE_COLORS[cell.type].color : '#FF6B9D';
      roundRectPath(ctx, -jw / 2, -jh / 2, jw, jh, jRad);
      ctx.fillStyle = col;
      ctx.fill();
    }

    // 2. 特效格动态能量环（4消直线脉冲金框 / LT炸弹脉冲红框）
    if (cell.special === 'lineH' || cell.special === 'lineV') {
      const pulse = 0.72 + 0.28 * Math.sin(time * 9);
      ctx.save();
      roundRectPath(ctx, -jw / 2 + 1, -jh / 2 + 1, jw - 2, jh - 2, jRad);
      ctx.fillStyle = `rgba(255, 232, 92, ${0.26 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = '#FFF3BF';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    } else if (cell.special === 'bomb') {
      const pulse = 0.95 + 0.06 * Math.sin(time * 10);
      ctx.save();
      ctx.scale(pulse, pulse);
      roundRectPath(ctx, -jw / 2, -jh / 2, jw, jh, jRad);
      ctx.fillStyle = 'rgba(255, 232, 92, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. 在果冻方块内居中绘制角色表情包贴纸（或 5 消七彩彩虹星）
    if (cell.special === 'rainbow') {
      ctx.save();
      ctx.rotate(time * 2.4);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, half * 0.78);
      grad.addColorStop(0, '#FFF9DB');
      grad.addColorStop(0.45, '#FFD43B');
      grad.addColorStop(0.75, '#FF6B9D');
      grad.addColorStop(1, '#339AF0');
      ctx.fillStyle = grad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? half * 0.78 : half * 0.36;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // 单主将/合体双子专场：保持 1:1 比例清晰嵌套在果冻方块中央，并保留顶部高光与底部厚边层次
      const spIdx = tileMeta.sprite != null ? tileMeta.sprite : cell.type;
      const tileHeroId = tileMeta.spriteHero || activeHero.id;
      const stickerRaw = getSpriteImg(tileHeroId, 'full', spIdx);
      const stickerImg = getFastSprite(stickerRaw, `tile_${tileHeroId}_${spIdx}`, 144);
      if (stickerImg) {
        const boxW = jw * 0.82;
        const boxH = jh * 0.82;
        drawContain(ctx, stickerImg, 0, -jh * 0.03, boxW, boxH);
      } else {
        const fallbackIdx = tileHeroId === 'doro' ? 1 : (tileHeroId === 'guga' ? 2 : activeHeroIdx);
        drawMemeFace(ctx, fallbackIdx, half * 0.62, 1, time, false, tileMeta.prop);
        drawMoodProp(ctx, tileMeta.prop, half * 0.62);
      }
    }

    // 4. 选中状态超清晰发光果冻框 + 四角准星（画在贴纸与果冻边缘上层，一眼认出选中棋子！）
    if (opts.isSelected) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 12);
      ctx.save();
      roundRectPath(ctx, -jw / 2 - 1.5, -jh / 2 - 1.5, jw + 3, jh + 3, jRad + 2);
      ctx.strokeStyle = `rgba(255, 107, 0, ${0.88 + pulse * 0.12})`;
      ctx.lineWidth = 5;
      ctx.stroke();
      roundRectPath(ctx, -jw / 2 - 0.5, -jh / 2 - 0.5, jw + 1, jh + 1, jRad + 1);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // 四角高亮金白小括号，增强点击反馈
      const bx = jw / 2 + 2.5, by = jh / 2 + 2.5, bl = Math.max(7, Math.min(jw, jh) * 0.22);
      ctx.strokeStyle = '#FFF066';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx * bx, sy * (by - bl));
        ctx.lineTo(sx * bx, sy * by);
        ctx.lineTo(sx * (bx - bl), sy * by);
        ctx.stroke();
      });
      ctx.restore();
    }

    // 5. 宾果特效格方向箭头 / 炸弹角标
    if (cell.special === 'lineH' || cell.special === 'lineV') {
      ctx.save();
      ctx.strokeStyle = '#FF6B00';
      ctx.lineWidth = 4;
      const drawArrows = () => {
        if (cell.special === 'lineH') {
          ctx.beginPath();
          ctx.moveTo(-half + 3, 0); ctx.lineTo(-half + 10, -5);
          ctx.moveTo(-half + 3, 0); ctx.lineTo(-half + 10, 5);
          ctx.moveTo(half - 3, 0); ctx.lineTo(half - 10, -5);
          ctx.moveTo(half - 3, 0); ctx.lineTo(half - 10, 5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -half + 3); ctx.lineTo(-5, -half + 10);
          ctx.moveTo(0, -half + 3); ctx.lineTo(5, -half + 10);
          ctx.moveTo(0, half - 3); ctx.lineTo(-5, half - 10);
          ctx.moveTo(0, half - 3); ctx.lineTo(5, half - 10);
          ctx.stroke();
        }
      };
      drawArrows();
      ctx.strokeStyle = '#FFF9DB';
      ctx.lineWidth = 2;
      drawArrows();
      ctx.restore();
    } else if (cell.special === 'bomb') {
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💥', half * 0.56, -half * 0.36);
    }

    // 6. 宾果障碍物覆盖层
    if (cell.obstacle) {
      const rad = Math.max(7, size * 0.2);
      if (cell.obstacle === 'mystery') {
        roundRectPath(ctx, -half + 2, -half + 2, size - 4, size - 4, rad);
        ctx.fillStyle = '#243456';
        ctx.fill();
        ctx.strokeStyle = '#FFD43B';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = '#FFE066';
        ctx.font = `900 ${Math.round(size * 0.56)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 2);
      } else if (cell.obstacle === 'lock') {
        ctx.strokeStyle = '#343A40';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-half + 5, -half + 5); ctx.lineTo(half - 5, half - 5);
        ctx.moveTo(half - 5, -half + 5); ctx.lineTo(-half + 5, half - 5);
        ctx.stroke();
        ctx.fillStyle = '#212529';
        roundRectPath(ctx, -11, -9, 22, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#FFE066';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('忙', 0, 1);
      } else if (cell.obstacle === 'bubble') {
        ctx.fillStyle = 'rgba(116, 192, 252, 0.40)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, half * 0.90, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(-half * 0.32, -half * 0.34, 5, 3, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (cell.obstacle === 'sticker') {
        ctx.save();
        ctx.rotate(-0.10);
        roundRectPath(ctx, -half * 0.76, -half * 0.58, size * 0.76, size * 0.58, 5);
        ctx.fillStyle = '#FFE3E3';
        ctx.fill();
        ctx.strokeStyle = '#C92A2A';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#C92A2A';
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('404', 0, 1);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // ============== 绘制战场单位（含普攻挥击与 3阶/最强觉醒最终形态专属攻击动作＆残影！） ==============
  function drawAllyUnit(ctx, u, time) {
    const bob = Math.sin(u.animPhase) * 2.5;
    const isFinal = Boolean(u.isApex || u.tier >= 3);
    const atkDur = u.attackDur || 0.25;
    const atkActive = (u.attackAnim || 0) > 0;
    const ap = atkActive ? Math.max(0, Math.min(1, 1 - u.attackAnim / atkDur)) : 0;
    const ang = u.attackAngle != null ? u.attackAngle : -Math.PI / 2;

    // 计算当前帧攻击位移、腾空高度、旋转与挤压拉伸变形
    let offX = 0, offY = 0, extraRot = 0, scX = 1, scY = 1;
    let ghostTrail = 0;
    if (atkActive) {
      if (!isFinal) {
        // 1/2 阶：干脆朝目标方向前扑回弹 + Q 弹拉伸
        const lunge = Math.sin(ap * Math.PI) * 8;
        offX = Math.cos(ang) * lunge;
        offY = Math.sin(ang) * lunge;
        const stretch = Math.sin(ap * Math.PI) * 0.14;
        scX = 1 + stretch * 0.6;
        scY = 1 - stretch * 0.5;
        extraRot = (u.facing || 1) * Math.sin(ap * Math.PI) * 0.16;
      } else if (u.heroId === 'naiwa') {
        // 奶娃最终形态：先深吸压扁蓄力胀大 -> 猛弹前冲仰头狂笑高频震颤！
        if (ap < 0.28) {
          const t0 = ap / 0.28;
          scX = 1 + 0.24 * t0;
          scY = 1 - 0.20 * t0;
          offY = 4 * t0;
        } else {
          const t1 = (ap - 0.28) / 0.72;
          const burst = Math.sin(t1 * Math.PI);
          offX = Math.cos(ang) * burst * 14;
          offY = Math.sin(ang) * burst * 14 - burst * 8;
          scX = 1 - 0.14 * burst;
          scY = 1 + 0.24 * burst;
          extraRot = Math.sin(ap * 36) * 0.22 * (1 - t1 * 0.5);
          ghostTrail = burst;
        }
      } else if (u.heroId === 'doro') {
        // Doro 最终形态：天使凌空跃起后仰蓄力 -> 俯冲旋身甩出圣光大橘子！
        const arc = Math.sin(ap * Math.PI);
        offX = Math.cos(ang) * arc * 13;
        offY = Math.sin(ang) * arc * 10 - arc * 16;
        extraRot = Math.sin(ap * Math.PI * 2) * 0.34;
        scX = 1 + arc * 0.14;
        scY = 1 + arc * 0.14;
        ghostTrail = arc;
      } else if (u.heroId === 'guga') {
        // 咕嘎最终形态：烈焰高速突刺重拳（带 2 层火红残影！）+ 旋身挥勾拳
        const thrust = Math.sin(Math.min(1, ap * 1.38) * Math.PI);
        const side = (u.attackSeq || 0) % 2 === 0 ? 1 : -1;
        offX = Math.cos(ang) * thrust * 21;
        offY = Math.sin(ang) * thrust * 21 - thrust * 5;
        extraRot = side * thrust * 0.38;
        scX = 1 + thrust * 0.20;
        scY = 1 - thrust * 0.10;
        ghostTrail = thrust;
      } else if (u.heroId === 'doroguga') {
        // 咕嘎×Doro 合体最终形态：腾空旋身猛冲 + 粉橙烈焰双重残影！
        const surge = Math.sin(Math.min(1, ap * 1.25) * Math.PI);
        const side = (u.attackSeq || 0) % 2 === 0 ? 1 : -1;
        offX = Math.cos(ang) * surge * 18;
        offY = Math.sin(ang) * surge * 14 - surge * 14;
        extraRot = side * Math.sin(ap * Math.PI * 2) * 0.34;
        scX = 1 + surge * 0.18;
        scY = 1 + surge * 0.12;
        ghostTrail = surge;
      } else {
        // 大肥鱼最终形态：凌空优雅 360° 旋身猛扣满尖大碗白饭！
        const arc = Math.sin(ap * Math.PI);
        offX = Math.cos(ang) * arc * 11;
        offY = Math.sin(ang) * arc * 9 - arc * 13;
        extraRot = (u.facing || 1) * ap * Math.PI * 2;
        scX = 1 + arc * 0.15;
        scY = 1 + arc * 0.15;
        ghostTrail = arc;
      }
    }

    ctx.save();
    ctx.translate(u.x, u.y + bob);

    // 脚底投影保持在地面（单位跃起/冲刺时更有立体腾空感！）
    ctx.fillStyle = 'rgba(71, 45, 28, 0.22)';
    ctx.beginPath();
    ctx.ellipse(offX * 0.55, u.radius * 0.85, u.radius * 0.85, u.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawHeroId = u.spriteHero || u.heroId;
    const fullIdx = u.combatImgIdx != null ? u.combatImgIdx : 0;
    const fullRaw = getSpriteImg(drawHeroId, 'full', fullIdx);
    const fullImg = getFastSprite(fullRaw, `full_${drawHeroId}_${fullIdx}`, 160);
    const drawSize = u.isApex ? 82 : (u.tier === 3 ? 62 : (u.tier === 2 ? 48 : 36));

    // 最终形态专属：轻量彩色半透明动作残影（零 ctx.filter，纯 GPU 合成 60fps 丝滑！）
    if (isFinal && ghostTrail > 0.15 && fullImg) {
      const ghostCount = (u.heroId === 'guga' || u.heroId === 'doroguga') ? 2 : 1;
      for (let g = ghostCount; g >= 1; g--) {
        const frac = g * 0.38;
        ctx.save();
        ctx.translate(offX * (1 - frac), offY * (1 - frac));
        ctx.rotate(extraRot * (1 - frac * 0.5));
        ctx.scale(scX, scY);
        const tint = u.heroId === 'doroguga'
          ? (g === 1 ? 'rgba(255,92,141,0.34)' : 'rgba(255,146,43,0.34)')
          : (u.heroId === 'guga' ? 'rgba(255,64,80,0.34)' : (u.heroId === 'fatfish' ? 'rgba(56,189,248,0.34)' : (u.heroId === 'doro' ? 'rgba(255,126,182,0.34)' : 'rgba(255,224,102,0.34)')));
        ctx.globalAlpha = 0.45 * ghostTrail * (1 / g);
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.arc(0, -2, drawSize * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.28 * ghostTrail * (1 / g);
        drawContain(ctx, fullImg, 0, -2, drawSize, drawSize);
        ctx.restore();
      }
    }

    // 应用单位攻击位移动作
    ctx.translate(offX, offY);

    if (u.isApex || u.tier >= 4) {
      // 最强觉醒形态：双层旋转金色圣环 + 霸气发光底座 + 头顶皇冠名牌！
      ctx.save();
      ctx.strokeStyle = '#FFE46B';
      ctx.lineWidth = atkActive ? 5.2 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, u.radius + 9 + Math.sin(time * 12) * 2.5 + (atkActive ? 4 : 0), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = u.color || '#FF7EB6';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.rotate(time * (atkActive ? 7 : 3));
      ctx.beginPath();
      ctx.arc(0, 0, u.radius + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (u.tier >= 3) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.95)';
      ctx.lineWidth = atkActive ? 4.2 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, u.radius + 4 + Math.sin(time * 10) * 1.5 + (atkActive ? 3 : 0), 0, Math.PI * 2);
      ctx.stroke();
    } else if (u.tier === 2) {
      ctx.strokeStyle = u.color || 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, u.radius + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 战场全身战斗形象（叠加攻击旋转与挤压拉伸动效，用纯矢量圣光底盘替代高耗 ctx.filter！）
    if (fullImg) {
      const tilt = Math.sin(u.animPhase * 1.1) * 0.08 + extraRot;
      ctx.save();
      if (u.isApex || (isFinal && atkActive)) {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.34)';
        ctx.beginPath();
        ctx.arc(0, -2, drawSize * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(tilt);
      ctx.scale(scX, scY);
      drawContain(ctx, fullImg, 0, -2, drawSize, drawSize);
      ctx.restore();
    } else {
      ctx.save();
      ctx.rotate(extraRot);
      ctx.scale(scX, scY);
      drawMemeFace(ctx, u.heroIdx, u.radius, u.tier, time, false, u.prop);
      if (u.prop) drawMoodProp(ctx, u.prop, u.radius);
      ctx.restore();
    }

    if (u.isApex) {
      const sec = u.apexLife != null ? ` ${Math.ceil(u.apexLife)}s` : '';
      ctx.font = '900 11px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3B2010';
      ctx.strokeText(`👑最强觉醒${sec}`, 0, -u.radius - 13);
      ctx.fillStyle = '#FFE46B';
      ctx.fillText(`👑最强觉醒${sec}`, 0, -u.radius - 13);
    }

    if (u.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(0, 0, u.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (u.stunTimer > 0) {
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💫', 0, -u.radius - 10);
    }
    if (u.hp < u.maxHp) {
      drawMiniHp(ctx, 0, -u.radius - 7, u.radius * 1.8, u.hp / u.maxHp, '#51CF66');
    }
    ctx.restore();
  }

  function drawEnemy(ctx, e, time) {
    const bob = Math.sin(e.animPhase) * (e.isBoss ? 3 : 2);
    ctx.save();
    ctx.translate(e.x, e.y + bob);

    ctx.fillStyle = 'rgba(40, 20, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.85, e.radius * 0.88, e.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.toyTimer > 0) {
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.88, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🤣', 0, 1);
    } else if (e.isPvpHero) {
      ctx.strokeStyle = '#FF5C6C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
      const oppImg = getSpriteImg(e.heroId, 'full', e.combatImgIdx != null ? e.combatImgIdx : 0);
      if (isReady(oppImg)) {
        const ds = e.tier === 3 ? 58 : (e.tier === 2 ? 44 : 35);
        ctx.drawImage(oppImg, -ds / 2, -ds / 2 - 2, ds, ds);
      } else {
        drawMemeFace(ctx, e.heroIdx, e.radius, e.tier, time, false, e.prop);
        if (e.prop) drawMoodProp(ctx, e.prop, e.radius);
      }
    } else if (e.isBoss) {
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
      const bossHero = G.HEROES.find(h => h.id === e.heroKey);
      const bossCs = (bossHero && bossHero.combatSprites) || { boss: 0 };
      const bossSpIdx = bossCs.boss != null ? bossCs.boss : 0;
      const bossRaw = bossHero ? getSpriteImg(bossHero.id, 'full', bossSpIdx) : null;
      const bossImg = bossRaw ? getFastSprite(bossRaw, `boss_${bossHero.id}_${bossSpIdx}`, 160) : null;
      if (bossHero && bossImg) {
        const ds = e.radius * 2.45;
        ctx.save();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.beginPath();
        ctx.arc(0, -4, ds * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(bossImg, -ds / 2, -ds / 2 - 4, ds, ds);
        ctx.restore();
      } else if (e.heroKey === 'naiwa') drawMemeFace(ctx, 0, e.radius, 3, time, true, 'laugh');
      else if (e.heroKey === 'doro') drawMemeFace(ctx, 1, e.radius, 3, time, true, 'orange');
      else if (e.heroKey === 'guga') drawMemeFace(ctx, 2, e.radius, 3, time, true, 'boxing');
      else if (e.heroKey === 'fatfish') drawMemeFace(ctx, 3, e.radius, 3, time, true, 'rice');
      else {
        ctx.fillStyle = e.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE066';
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.heroKey === 'ddl' ? 'DDL!' : 'BOSS', 0, 0);
        drawCrown(ctx, 0, -e.radius - 6, 14);
      }
    } else if (e.spriteKey) {
      // ✨ B站 Toy 联动高人气新怪离屏预缩放高清立绘渲染（512->144 零缩采样开销 + 零 ctx.filter！）
      const eRaw = getEnemyImg(e.spriteKey);
      const eImg = getFastSprite(eRaw, `enemy_${e.spriteKey}`, 144);
      if (eImg) {
        const ds = e.radius * 2.55;
        ctx.save();
        if (e.spriteKey === 'fries_seagull') {
          // 抢薯条海鸥：低空滑翔摆翼俯冲
          const swoopY = -7 + Math.sin(time * 9 + e.animPhase) * 3.5;
          const tilt = Math.sin(time * 8 + e.animPhase) * 0.14;
          ctx.translate(0, swoopY);
          ctx.rotate(tilt);
        } else if (e.spriteKey === 'hajimi_cat') {
          // 哈基米圆头猫：元气弹跳疾走
          const hop = Math.abs(Math.sin(e.animPhase * 1.6)) * 5.2;
          ctx.translate(0, -hop);
          ctx.rotate(Math.sin(e.animPhase * 1.6) * 0.08);
        } else if (e.spriteKey === 'capybara_chill') {
          // 松弛卡皮巴拉：淡定禅意微微摇晃 + 头顶金光
          ctx.rotate(Math.sin(time * 2.4 + e.animPhase) * 0.04);
          ctx.fillStyle = 'rgba(255, 212, 59, 0.20)';
          ctx.beginPath();
          ctx.arc(0, -ds * 0.32, e.radius * 0.52, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.spriteKey === 'router_502') {
          // 502断网路由器：即将锁盘时抖动冒红波预警
          if (e.skillLeft > 0 && e.skillLeft < 1.3) {
            ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2);
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, -4, e.radius + 5 + Math.sin(time * 18) * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.drawImage(eImg, -ds / 2, -ds / 2 - 2, ds, ds);
        if (e.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(0, -2, e.radius * 0.92, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = e.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    } else if (e.typeKey === 'dark_doro' || e.typeKey === 'dark_guga' || e.typeKey === 'dark_fish') {
      const mId = e.typeKey === 'dark_doro' ? 'doro' : (e.typeKey === 'dark_guga' ? 'guga' : 'fatfish');
      const mRaw = getSpriteImg(mId, 'full', 0);
      const mImg = getTintedSprite(mRaw, `dark_${mId}`, 'rgba(58, 18, 86, 0.42)', 144);
      if (mImg) {
        const ds = e.radius * 2.4;
        ctx.drawImage(mImg, -ds / 2, -ds / 2, ds, ds);
      } else {
        drawMemeFace(ctx, mId === 'doro' ? 1 : (mId === 'guga' ? 2 : 3), e.radius, 1, time, true);
      }
    } else {
      const r = e.radius;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = e.slowTimer > 0 ? '#74C0FC' : '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.05, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.05, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      ctx.fill();

      if (e.typeKey === 'cone404') {
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, -r * 0.55);
        ctx.lineTo(0, -r * 1.45);
        ctx.lineTo(r * 0.72, -r * 0.55);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (e.typeKey === 'bucket') {
        ctx.fillStyle = '#EF4444';
        roundRectPath(ctx, -r * 0.7, -r * 1.25, r * 1.4, r * 0.82, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.fillRect(-r * 0.65, -r * 0.92, r * 1.3, r * 0.24);
      } else if (e.typeKey === 'scooter') {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(0, -r * 0.5, r * 0.72, Math.PI, 0);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-r * 0.8, r * 0.65, r * 1.6, 5);
      } else if (e.typeKey === 'keyboard') {
        ctx.fillStyle = '#A855F7';
        roundRectPath(ctx, -r * 0.85, r * 0.18, r * 1.7, r * 0.52, 3);
        ctx.fill(); ctx.stroke();
      } else if (e.typeKey === 'sniper') {
        // 差评弹幕喷子：猩红狙击护目镜 + 扩音喇叭
        ctx.fillStyle = '#EF4444';
        roundRectPath(ctx, -r * 0.72, -r * 0.34, r * 1.44, r * 0.42, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE46B';
        ctx.fillRect(-r * 0.45, -r * 0.22, r * 0.90, r * 0.16);
        ctx.fillStyle = '#B91C1C';
        ctx.beginPath();
        ctx.moveTo(r * 0.45, r * 0.25);
        ctx.lineTo(r * 1.22, r * 0.02);
        ctx.lineTo(r * 1.22, r * 0.62);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (e.typeKey === 'shielder') {
        // 防弹咖啡盾：厚实金属咖啡防弹盾牌挡在身前！
        ctx.fillStyle = '#78350F';
        roundRectPath(ctx, -r * 0.95, -r * 0.15, r * 1.9, r * 1.15, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.fillRect(-r * 0.72, r * 0.10, r * 1.44, r * 0.42);
        ctx.strokeRect(-r * 0.72, r * 0.10, r * 1.44, r * 0.42);
      } else if (e.typeKey === 'bomber') {
        // DDL 自爆闹钟：红闪响铃炸弹怪！
        const pulse = 0.85 + 0.18 * Math.sin(time * 22);
        ctx.save();
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 左右响铃耳
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(-r * 0.72, -r * 0.78, r * 0.34, 0, Math.PI * 2);
        ctx.arc(r * 0.72, -r * 0.78, r * 0.34, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 闪烁 DDL 字样
        ctx.fillStyle = '#FFF';
        ctx.font = '900 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('DDL', 0, 1);
        ctx.restore();
      }
    }

    if (e.isBoss && e.enraged) {
      ctx.strokeStyle = 'rgba(255, 59, 92, 0.95)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 11 + Math.sin(time * 16) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.isBoss && e.castTimer > 0) {
      // Boss 专属技能 1.35s 蓄力预警圈 + 头顶读条（可用眩晕技能打断！）
      const prog = Math.max(0, Math.min(1, 1 - e.castTimer / (e.castDur || 1.35)));
      ctx.save();
      ctx.strokeStyle = '#FFE46B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 14 - prog * 5, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 59, 92, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '900 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#3B2010'; ctx.lineWidth = 3;
      ctx.strokeText(`⚡ ${e.castLabel || '蓄力中'}`, 0, -e.radius - 16);
      ctx.fillStyle = '#FFE46B';
      ctx.fillText(`⚡ ${e.castLabel || '蓄力中'}`, 0, -e.radius - 16);
      ctx.restore();
    } else if (e.isBoss && e.ccImmuneTimer > 0 && e.stunTimer <= 0) {
      ctx.font = '900 10px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#3B2010'; ctx.lineWidth = 2.5;
      ctx.strokeText(e.enraged ? '🔥狂暴霸体' : '🛡️霸体', 0, -e.radius - 13);
      ctx.fillStyle = '#FFE46B';
      ctx.fillText(e.enraged ? '🔥狂暴霸体' : '🛡️霸体', 0, -e.radius - 13);
    }

    if (e.stunTimer > 0) {
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.slowTimer > 0 ? '❄️' : '💫', 0, -e.radius - 10);
    }
    if (e.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    drawMiniHp(ctx, 0, -e.radius - 7, e.radius * 1.9, e.hp / e.maxHp, '#FF5C6C');
    ctx.restore();
  }

  function drawMiniHp(ctx, x, y, w, ratio, color) {
    const r = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = '#3A2216';
    ctx.fillRect(x - w / 2, y, w, 4.5);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2 + 0.5, y + 0.5, (w - 1) * r, 3.5);
  }

  function drawCannon(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#E6B35A';
    roundRectPath(ctx, -8, -14, 16, 16, 5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#52341F';
    ctx.fillRect(-6, -15, 12, 4);
    ctx.fillStyle = '#C98A3A';
    ctx.beginPath();
    ctx.arc(0, 2, 10, Math.PI, 0);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ============== 四主角专属梗弹幕绘制（奶娃笑声波 / Doro旋转欧润吉 / 咕嘎大红拳 / 大肥鱼热腾腾白米饭！） ==============
  function drawProjectile(ctx, p, time = 0) {
    const isFinal = Boolean(p.isApex || p.tier >= 3);
    const ang = p.angle != null ? p.angle : -Math.PI / 2;
    const spin = p.spin != null ? p.spin : time * 8;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (p.side === 'enemy') {
      // 敌方远程弹幕（差评喷子红刺弹 / Boss 红黑震荡冲击球）
      if (p.isBossOrb) {
        ctx.rotate(spin);
        ctx.fillStyle = '#991B1B';
        ctx.strokeStyle = '#FFE46B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF3B5C';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(ang);
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#3B2010';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-7, -5);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (p.heroId === 'naiwa') {
      // 1. 奶娃专属：金色多层「笑声波」攻击（弧形音浪 + 跳跃漫画字“哈 / 哈哈!”）
      ctx.rotate(ang);
      const layers = p.isApex ? 3 : (p.tier >= 2 ? 2 : 1);
      const baseR = p.isApex ? 15 : (p.tier >= 3 ? 12 : (p.tier >= 2 ? 10 : 8));

      // 尾部微光音波拖尾
      const grad = ctx.createLinearGradient(-22, 0, 6, 0);
      grad.addColorStop(0, 'rgba(255, 224, 102, 0)');
      grad.addColorStop(1, 'rgba(255, 212, 59, 0.55)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-22, -baseR * 0.45);
      ctx.lineTo(4, -baseR * 0.95);
      ctx.lineTo(4, baseR * 0.95);
      ctx.lineTo(-22, baseR * 0.45);
      ctx.closePath();
      ctx.fill();

      // 弧形金色笑声波纹
      for (let i = 0; i < layers; i++) {
        const rr = baseR - i * 3.5;
        const ox = -i * 5;
        ctx.strokeStyle = INK;
        ctx.lineWidth = (isFinal ? 5.6 : 4.4) - i * 0.6;
        ctx.beginPath();
        ctx.arc(ox, 0, rr, -0.95, 0.95);
        ctx.stroke();

        ctx.strokeStyle = i === 0 ? '#FFE46B' : '#FFF9DB';
        ctx.lineWidth = (isFinal ? 3.2 : 2.4) - i * 0.4;
        ctx.beginPath();
        ctx.arc(ox, 0, rr, -0.95, 0.95);
        ctx.stroke();
      }
      // 声波中心俏皮“哈”字（摆正角度便于玩家一眼看清笑声波！）
      ctx.rotate(-ang);
      ctx.font = `900 ${isFinal ? 12 : 10}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;
      const laughTxt = p.isApex ? '哈哈!' : '哈';
      ctx.strokeText(laughTxt, -4, 0);
      ctx.fillStyle = '#FFE46B';
      ctx.fillText(laughTxt, -4, 0);

    } else if (p.heroId === 'doro') {
      // 2. Doro 专属：高速旋转发光「欧润吉（大橘子）」攻击（带嫩绿叶子＆粉色星尾！）
      const r = p.isApex ? 12.5 : (p.tier >= 3 ? 10.5 : (p.tier >= 2 ? 8.5 : 7));

      // 粉橙流星尾迹
      ctx.save();
      ctx.rotate(ang);
      const tLen = isFinal ? 28 : 18;
      const grad = ctx.createLinearGradient(-tLen, 0, 0, 0);
      grad.addColorStop(0, 'rgba(255, 126, 182, 0)');
      grad.addColorStop(1, isFinal ? 'rgba(255, 126, 182, 0.78)' : 'rgba(255, 169, 77, 0.62)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-tLen, -r * 0.25);
      ctx.lineTo(0, -r * 0.85);
      ctx.lineTo(0, r * 0.85);
      ctx.lineTo(-tLen, r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 最终形态附加粉金圣光光环
      if (isFinal) {
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 旋转的立体欧润吉橘子主体
      ctx.rotate(spin);
      const oGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.12, 0, 0, r);
      oGrad.addColorStop(0, '#FFD43B');
      oGrad.addColorStop(0.55, '#FF922B');
      oGrad.addColorStop(1, '#E8590C');
      ctx.fillStyle = oGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 橘子顶部小蒂与翠绿小叶
      ctx.fillStyle = '#51CF66';
      ctx.strokeStyle = '#2B5924';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(r * 0.32, -r * 0.92, r * 0.52, r * 0.26, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 橘皮反光点
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.28, r * 0.22, 0, Math.PI * 2);
      ctx.fill();

    } else if (p.heroId === 'fatfish') {
      // 3. 大肥鱼专属：热腾腾「白米饭团 / 满尖蓝边大碗白饭」攻击！
      const r = p.isApex ? 13.5 : (p.tier >= 3 ? 11.5 : (p.tier >= 2 ? 9.5 : 7.5));

      // 冰蓝深海水花尾迹
      ctx.save();
      ctx.rotate(ang);
      const tLen = isFinal ? 26 : 16;
      const grad = ctx.createLinearGradient(-tLen, 0, 0, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(1, 'rgba(125, 211, 252, 0.72)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-tLen, -r * 0.3);
      ctx.lineTo(0, -r * 0.85);
      ctx.lineTo(0, r * 0.85);
      ctx.lineTo(-tLen, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 最终形态附加赛博青蓝旋转冰环
      if (isFinal) {
        ctx.save();
        ctx.rotate(spin * 0.8);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }

      if (p.tier >= 2 || p.isApex) {
        // 2阶/3阶/最强觉醒：满满冒尖的大碗白米饭（倾斜微晃飞砸！）
        ctx.rotate(Math.sin(spin * 0.7) * 0.28);
        // 堆成圆拱小山的雪白米饭
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -r * 0.06, r * 0.88, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 饭粒微纹理小点
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.42, 1.3, 0, Math.PI * 2);
        ctx.arc(r * 0.08, -r * 0.56, 1.3, 0, Math.PI * 2);
        ctx.arc(r * 0.36, -r * 0.34, 1.3, 0, Math.PI * 2);
        ctx.fill();
        // 蓝白瓷碗碗身 + 蓝边条纹
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.arc(0, -r * 0.06, r * 0.94, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.82, r * 0.16);
        ctx.lineTo(r * 0.82, r * 0.16);
        ctx.stroke();
        // 热腾腾蒸汽小波浪
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.25, -r * 1.05);
        ctx.quadraticCurveTo(-r * 0.42, -r * 1.32, -r * 0.18, -r * 1.52);
        ctx.moveTo(r * 0.22, -r * 1.02);
        ctx.quadraticCurveTo(r * 0.08, -r * 1.28, r * 0.30, -r * 1.48);
        ctx.stroke();
      } else {
        // 1阶：雪白饱满 Q 弹米饭团 + 蓝海苔托底！
        ctx.rotate(spin * 0.6);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(r * 1.15, r * 0.15, r * 0.82, r * 0.82);
        ctx.quadraticCurveTo(0, r * 1.02, -r * 0.82, r * 0.82);
        ctx.quadraticCurveTo(-r * 1.15, r * 0.15, 0, -r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 底部一小块深蓝小海苔
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(-r * 0.42, r * 0.32, r * 0.84, r * 0.50);
      }

    } else {
      // 4. 咕嘎飞拳兜底：高速飞旋大红拳套
      ctx.rotate(ang);
      const r = isFinal ? 11 : 8;
      ctx.fillStyle = '#E53935';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE46B';
      ctx.fillRect(-r * 1.1, -r * 0.5, r * 0.45, r);
      ctx.strokeRect(-r * 1.1, -r * 0.5, r * 0.45, r);
    }
    ctx.restore();
  }

  // ============== 绘制首页营地动态展示画布（按 1.奶娃 2.Doro 3.咕嘎 4.大肥鱼 排排站） ==============
  function drawHomeCamp(ctx, w, h, time, save) {
    ctx.clearRect(0, 0, w, h);

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#36C2EB');
    sky.addColorStop(1, '#8BEBFF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    const cx1 = ((time * 12) % (w + 90)) - 45;
    ctx.beginPath();
    ctx.arc(cx1, 36, 16, 0, Math.PI * 2);
    ctx.arc(cx1 + 16, 32, 20, 0, Math.PI * 2);
    ctx.arc(cx1 + 34, 38, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2BB8E8';
    ctx.fillRect(0, h * 0.44, w, h * 0.56);

    const mx = w - 62 + Math.sin(time * 2) * 14;
    const my = h * 0.52 + Math.cos(time * 3) * 3;
    ctx.save();
    ctx.translate(mx, my);
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.lineTo(0, -20); ctx.lineTo(8, -8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 绿草小岛 + 红白灯塔
    ctx.fillStyle = '#74D654';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.44, h * 0.72, w * 0.42, h * 0.32, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.save();
    ctx.translate(w * 0.38, h * 0.44);
    ctx.fillStyle = '#FFF7E8';
    ctx.beginPath();
    ctx.moveTo(-16, 20); ctx.lineTo(-11, -34); ctx.lineTo(11, -34); ctx.lineTo(16, 20);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF5C6C';
    ctx.fillRect(-13, -14, 26, 12);
    ctx.beginPath();
    ctx.moveTo(-15, -34); ctx.lineTo(0, -52); ctx.lineTo(15, -34); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 石头城墙
    ctx.fillStyle = '#A8B6C2';
    ctx.beginPath();
    ctx.ellipse(w * 0.45, h * 0.88, w * 0.43, h * 0.24, 0, Math.PI, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 城墙后方按 1.奶娃 2.Doro 3.咕嘎 4.大肥鱼 排排站（优先渲染高清透明全身 PNG！）
    const unlocked = new Set(save.unlockedHeroes || ['naiwa']);
    const positions = [
      { idx: 0, id: 'naiwa',   imgIdx: 1, x: w * 0.21, y: h * 0.69, prop: 'belly' },
      { idx: 1, id: 'doro',    imgIdx: 1, x: w * 0.37, y: h * 0.65, prop: 'orange' },
      { idx: 2, id: 'guga',    imgIdx: 1, x: w * 0.54, y: h * 0.65, prop: 'boxing' },
      { idx: 3, id: 'fatfish', imgIdx: 0, x: w * 0.71, y: h * 0.69, prop: 'rice' }
    ];
    for (const pos of positions) {
      const hero = G.HEROES[pos.idx];
      const isMain = save.selectedHero === hero.id;
      const isUnlocked = unlocked.has(hero.id);
      const jump = Math.abs(Math.sin(time * (isMain ? 5 : 3) + pos.idx)) * (isMain ? 10 : 4);
      const heroCs = (hero && hero.combatSprites) || { 3: pos.imgIdx };
      const campImg = getSpriteImg(pos.id, 'full', isMain ? (heroCs[3] != null ? heroCs[3] : pos.imgIdx) : pos.imgIdx);
      ctx.save();
      ctx.translate(pos.x, pos.y - jump);
      if (isReady(campImg)) {
        const ds = isMain ? 66 : 52;
        if (!isUnlocked) {
          ctx.globalAlpha = 0.42;
        }
        ctx.drawImage(campImg, -ds / 2, -ds / 2, ds, ds);
        ctx.globalAlpha = 1;
        if (!isUnlocked) {
          ctx.fillStyle = '#FFE46B';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.font = '900 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText('🔒', 0, 6);
          ctx.fillText('🔒', 0, 6);
        }
      } else if (isUnlocked) {
        drawMemeFace(ctx, pos.idx, isMain ? 24 : 19, isMain ? 3 : 1, time, false, pos.prop);
      } else {
        ctx.globalAlpha = 0.58;
        drawMemeFace(ctx, pos.idx, 18, 1, time, true, pos.prop);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFE46B';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('🔒', 0, 5);
        ctx.fillText('🔒', 0, 5);
      }
      ctx.restore();
    }

    for (let i = 0; i < 4; i++) {
      drawCannon(ctx, w * (0.24 + i * 0.16), h * 0.87);
    }
  }

  // ============== 首页中央小屏：2.0 高清 60fps 实战动态演示视频（5大主将+无边框连消触发+立绘Cut-In+专属全屏SSR爆发+弹幕！） ==============
  const DEMO_SCENE_DUR = 4.2;
  const DEMO_SCENES = [
    {
      id: 'naiwa', idx: 0,
      label: '1/5 奶娃·狂笑音波核爆',
      banner: '1.奶娃 · 5连消＋狂笑音波',
      color: '#FFD43B', accent: '#FF922B',
      full1: 0, full2: 5, full3: 1,
      tiles: [['naiwa', 1], ['naiwa', 2], ['naiwa', 1], ['naiwa', 1], ['naiwa', 5]],
      comboTag: '🌈 5连消 · 奶娃神降临!',
      ssrTag: '⚡ SSR全屏 · 狂笑洗脑核爆',
      danmaku: '全网呼叫奶家人!! 一体成型哈哈哈哈!',
      dmgColor: '#FFE46B', dmgTxt: '💥688',
      mobs: ['cone404', 'bucket', 'scooter']
    },
    {
      id: 'doro', idx: 1,
      label: '2/5 Doro·天降万斤欧润吉',
      banner: '2.Doro · 万斤欧润吉轰炸',
      color: '#FF7EB6', accent: '#FF922B',
      full1: 0, full2: 5, full3: 3,
      tiles: [['doro', 1], ['doro', 5], ['doro', 1], ['doro', 1], ['doro', 2]],
      comboTag: '✨ 4消光束 · UFO空降!',
      ssrTag: '🍊 SSR全屏 · 欧润吉流星雨',
      danmaku: '人！买欧润吉去吧!! 已发律师函警告!',
      dmgColor: '#FF922B', dmgTxt: '💥740',
      mobs: ['keyboard', 'boss_doro', 'sniper']
    },
    {
      id: 'guga', idx: 2,
      label: '3/5 咕嘎·烈焰薯条百裂拳',
      banner: '3.咕嘎 · 红温警告百裂拳',
      color: '#FF4D6D', accent: '#FFD43B',
      full1: 0, full2: 1, full3: 3,
      tiles: [['guga', 0], ['guga', 1], ['guga', 0], ['guga', 0], ['guga', 3]],
      comboTag: '🔥 红温警告 · 爆燃连消!',
      ssrTag: '🥊 SSR全屏 · 烈焰薯条乱拳',
      danmaku: '咕咕嘎嘎!! 别抢我薯条! 吃我大红拳套!',
      dmgColor: '#FF8787', dmgTxt: '💥796',
      mobs: ['shielder', 'boss_guga', 'bomber']
    },
    {
      id: 'fatfish', idx: 3,
      label: '4/5 大肥鱼·R1停机海啸',
      banner: '4.大肥鱼 · R1服务器海啸',
      color: '#38BDF8', accent: '#60A5FA',
      full1: 5, full2: 0, full3: 3,
      tiles: [['fatfish', 0], ['fatfish', 5], ['fatfish', 3], ['fatfish', 3], ['fatfish', 0]],
      comboTag: '🍚 吃光障碍 · 算力过载!',
      ssrTag: '⏳ SSR全屏 · 服务器繁忙海啸',
      danmaku: '我才没有吃白饭!! 服务器繁忙请稍后再试~',
      dmgColor: '#74C0FC', dmgTxt: '💥728',
      mobs: ['dark_fish', 'boss_fish', 'bucket']
    },
    {
      id: 'doroguga', idx: 4,
      label: '5/5 咕嘎×Doro·双子超新星',
      banner: '5.双子 · 25关隐藏合体',
      color: '#FF5C8D', accent: '#FFE46B',
      full1: 0, full2: 0, full3: 1,
      flank1Hero: 'doro', flank2Hero: 'guga',
      tiles: [['doro', 0], ['guga', 0], ['doro', 3], ['guga', 1], ['doroguga', 1]],
      comboTag: '💞 双厨狂喜 · 合体双子出击!',
      ssrTag: '💞 SSR全屏 · 天下第一好超新星',
      danmaku: '咕嘎Doro天下第一好!! 欧润吉+红拳双暴击!',
      dmgColor: '#FFE46B', dmgTxt: '💥999',
      mobs: ['shielder', 'boss_omega', 'bomber']
    }
  ];

  function drawHomeDemoVideo(ctx, rawW, rawH, time) {
    // 统一在 380×214 逻辑坐标系中绘制，自动适配 760×428 高清 2x 像素画布！
    const w = 380;
    const h = 214;
    const sx = rawW / w;
    const sy = rawH / h;

    const totalDur = DEMO_SCENE_DUR * DEMO_SCENES.length;
    const cycleT = ((time % totalDur) + totalDur) % totalDur;
    const sIdx = Math.floor(cycleT / DEMO_SCENE_DUR);
    const localT = cycleT - sIdx * DEMO_SCENE_DUR;
    const p = localT / DEMO_SCENE_DUR; // 0 ~ 1
    const sc = DEMO_SCENES[sIdx];

    // 阶段划分：0~0.34 城墙棋盘连消出兵 -> 0.34~0.48 冲锋交火+SSR蓄满 -> 0.48~0.92 立绘Cut-In+SSR全屏大招爆发 -> 0.92~1.0 光扫切镜
    const matchFlash = p < 0.34 ? Math.sin(Math.min(1, p / 0.34) * Math.PI) : 0;
    const ssrChargeP = Math.min(1, p / 0.46);
    const hitPhase = Math.max(0, (p - 0.48) / 0.44); // 0 ~ 1 (0.48 -> 0.92)
    const cutinPhase = p >= 0.46 && p < 0.78 ? (p - 0.46) / 0.32 : 0;
    const wipePhase = p >= 0.92 ? (p - 0.92) / 0.08 : 0;

    // 爆发期轻微镜头震动（增强打击感！）
    const shakeAmp = (hitPhase > 0.03 && hitPhase < 0.38) ? (1 - hitPhase / 0.38) * 3.2 : 0;
    const shakeX = shakeAmp ? Math.sin(time * 68) * shakeAmp : 0;
    const shakeY = shakeAmp ? Math.cos(time * 54) * shakeAmp * 0.7 : 0;

    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(shakeX, shakeY);

    // 1. 晴空热带海岛 + 碧蓝海浪 + 阳光沙滩（高饱和通透手游画质）
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 46);
    skyGrad.addColorStop(0, '#44BEFA');
    skyGrad.addColorStop(1, '#C4EEFF');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-6, -6, w + 12, 54);

    // 缓缓飘动的蓬松白云
    const cloudShift = (time * 8) % (w + 90);
    const drawCloud = (cx, cy, s) => {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(cx, cy, 10 * s, 0, Math.PI * 2);
      ctx.arc(cx + 10 * s, cy - 3 * s, 13 * s, 0, Math.PI * 2);
      ctx.arc(cx + 22 * s, cy, 9.5 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(w - cloudShift + 30, 17, 0.95);
    drawCloud(((w * 0.42 - cloudShift * 0.55) % (w + 60) + w + 60) % (w + 60) - 30, 13, 0.78);

    // 远景双层翡翠海岛
    ctx.fillStyle = '#48AD95';
    ctx.beginPath();
    ctx.moveTo(w * 0.54, 42);
    ctx.quadraticCurveTo(w * 0.65, 11, w * 0.77, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#64C7A6';
    ctx.beginPath();
    ctx.moveTo(w * 0.70, 42);
    ctx.quadraticCurveTo(w * 0.82, 17, w * 0.95, 42);
    ctx.closePath();
    ctx.fill();

    // 碧蓝海面 + 阳光碎波纹
    const seaGrad = ctx.createLinearGradient(0, 38, 0, 70);
    seaGrad.addColorStop(0, '#13A3E6');
    seaGrad.addColorStop(0.55, '#35CAF2');
    seaGrad.addColorStop(1, '#7CEAF8');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-6, 38, w + 12, 32);

    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    for (let g = 0; g < 6; g++) {
      const gx = ((g * 68 + time * 14) % (w - 20)) + 10;
      const gy = 46 + (g % 2) * 8;
      ctx.fillRect(gx, gy, 18 + (g % 3) * 6, 2);
    }

    // 暖亮阳光沙滩
    const sandGrad = ctx.createLinearGradient(0, 62, 0, h);
    sandGrad.addColorStop(0, '#FFF4C4');
    sandGrad.addColorStop(0.62, '#FBE098');
    sandGrad.addColorStop(1, '#E8C170');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(-6, 62, w + 12, h - 56);

    // 动态双层白泡沫浪线
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.moveTo(-6, 63);
    for (let x = -6; x <= w + 28; x += 24) {
      ctx.quadraticCurveTo(x + 12, 56 + Math.sin(time * 3.6 + x * 0.055) * 3.2, x + 24, 63);
    }
    ctx.lineTo(w + 28, 70);
    for (let x = w + 28; x >= -6; x -= 24) {
      ctx.quadraticCurveTo(x - 12, 65 + Math.sin(time * 3.6 + x * 0.055) * 2.4, x - 24, 70);
    }
    ctx.closePath();
    ctx.fill();

    // 左右摇曳椰子树叶 + 珊瑚海星 + 小卵石
    const sway = Math.sin(time * 2.4) * 0.06;
    ctx.save();
    ctx.translate(6, 44);
    ctx.rotate(sway);
    ctx.fillStyle = '#38B85B';
    ctx.beginPath(); ctx.ellipse(10, -4, 24, 6.5, -0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#53D472';
    ctx.beginPath(); ctx.ellipse(16, 4, 20, 5.5, 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(w - 4, 52);
    ctx.rotate(-sway);
    ctx.fillStyle = '#38B85B';
    ctx.beginPath(); ctx.ellipse(-12, -2, 20, 5.5, 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const drawStarfish = (px, py, r, rot) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = '#FF7F47';
      ctx.strokeStyle = '#C84E1A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawStarfish(26, 134, 7.5, 0.25);
    drawStarfish(w - 28, 128, 7, -0.35);

    // 2. 简洁明快的白砖城墙防线（紧贴底边，还原参考图清爽阳光海滩实机画面，无杂乱底部文字条！）
    const wallY = h - 20;
    ctx.fillStyle = '#CFE0F2';
    ctx.fillRect(-6, wallY + 4, w + 12, h - wallY + 6);
    ctx.fillStyle = '#A8C2DF';
    ctx.fillRect(-6, wallY + 12, w + 12, h - wallY);
    ctx.strokeStyle = '#33598C';
    ctx.lineWidth = 1.6;
    for (let x = 6; x < w; x += 28) {
      ctx.fillStyle = '#F7FBFF';
      ctx.fillRect(x, wallY - 3, 18, 8);
      ctx.strokeRect(x, wallY - 3, 18, 8);
    }
    ctx.beginPath(); ctx.moveTo(-6, wallY + 5); ctx.lineTo(w + 6, wallY + 5); ctx.stroke();

    // 4. 敌军阵线（含守关大 Boss + 护盾/自爆怪，中招后击退受击闪烁+眩晕！）
    const mobPos = [
      { bx: w * 0.22, by: 68, type: sc.mobs[0], isBoss: false },
      { bx: w * 0.50, by: 64, type: sc.mobs[1], isBoss: sc.mobs[1].startsWith('boss_') },
      { bx: w * 0.78, by: 68, type: sc.mobs[2], isBoss: false }
    ];
    mobPos.forEach((m, i) => {
      const mx = m.bx + Math.sin(time * 2.3 + i * 2.1) * (m.isBoss ? 8 : 13);
      const pushBack = hitPhase > 0 ? Math.sin(Math.min(1, hitPhase * 1.35) * Math.PI) * (m.isBoss ? 18 : 30) : 0;
      const my = m.by + Math.min(0.65, p) * 28 - pushBack;
      // 柔和地面投影
      ctx.fillStyle = 'rgba(130, 88, 34, 0.22)';
      ctx.beginPath();
      ctx.ellipse(mx, my + (m.isBoss ? 22 : 13), m.isBoss ? 22 : 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const eDef = (G.ENEMY_TYPES && G.ENEMY_TYPES[m.type]) || {};
      const fakeEnemy = {
        x: mx, y: my,
        radius: m.isBoss ? 21 : 14.5,
        typeKey: m.type,
        isBoss: m.isBoss,
        heroKey: eDef.heroKey || null,
        color: eDef.color || '#7C3AED',
        hp: Math.max(8, 100 - hitPhase * (m.isBoss ? 72 : 95)),
        maxHp: 100,
        animPhase: time * 7 + i,
        slowTimer: (sc.id === 'fatfish' || sc.id === 'doro' || sc.id === 'doroguga') && hitPhase > 0 ? 1 : 0,
        stunTimer: hitPhase > 0.14 ? 1 : 0,
        toyTimer: sc.id === 'naiwa' && hitPhase > 0.2 ? 1 : 0,
        hitFlash: hitPhase > 0.04 && hitPhase < 0.36 ? 0.12 : 0
      };
      drawEnemy(ctx, fakeEnemy, time);
    });

    // 5. 我方 1阶/2阶/SSR觉醒 跃过城墙斜向包抄突击（清爽阳光海滩构图 + 炫彩光环与弹幕）
    const allies = [
      { heroId: sc.flank1Hero || sc.id, imgIdx: sc.full1, sx: w * 0.22, sy: wallY - 14, ex: w * 0.28, ey: 136, size: 46 },
      { heroId: sc.flank2Hero || sc.id, imgIdx: sc.full2, sx: w * 0.78, sy: wallY - 14, ex: w * 0.72, ey: 134, size: 50 },
      { heroId: sc.id, imgIdx: sc.full3, sx: w * 0.50, sy: wallY - 10, ex: w * 0.50, ey: 132, size: 70, isUlt: true }
    ];
    const moveP = Math.min(1, p / 0.46);
    const ease = 1 - Math.pow(1 - moveP, 3);
    allies.forEach((a, i) => {
      const ax = a.sx + (a.ex - a.sx) * ease + Math.sin(time * 5.2 + i) * 3.5;
      const hop = moveP < 0.40 ? Math.sin((moveP / 0.40) * Math.PI) * 24 : 0;
      const ay = a.sy + (a.ey - a.sy) * ease - hop + Math.sin(time * 8 + i) * 2.2;
      const img = getSpriteImg(a.heroId, 'full', a.imgIdx);

      // 沙滩投影
      ctx.fillStyle = 'rgba(130, 88, 34, 0.24)';
      ctx.beginPath();
      ctx.ellipse(ax, ay + a.size * 0.42 + hop * 0.35, a.size * 0.34, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 冲锋阶段先打出各自专属普攻弹幕（0.24 ~ 0.48）
      if (p > 0.24 && p < 0.50) {
        const shotP = ((p - 0.24) * 4.5 + i * 0.33) % 1;
        const px = ax + (mobPos[i].bx - ax) * shotP;
        const py = ay - 10 + (mobPos[i].by - ay + 12) * shotP;
        drawProjectile(ctx, {
          heroId: a.heroId === 'doroguga' ? (i === 0 ? 'doro' : 'guga') : a.heroId,
          tier: a.isUlt ? 2 : 1,
          isApex: false,
          x: px, y: py,
          angle: -Math.PI / 2,
          spin: time * 10 + i
        }, time);
      }

      ctx.save();
      ctx.translate(ax, ay);
      if (a.isUlt) {
        // 底部炫彩光环
        ctx.strokeStyle = sc.color;
        ctx.lineWidth = hitPhase > 0 ? 3.8 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, a.size * 0.49 + Math.sin(time * 12) * 2.8, 0, Math.PI * 2);
        ctx.stroke();
        if (hitPhase > 0) {
          ctx.save();
          ctx.strokeStyle = '#FFE46B';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 4]);
          ctx.rotate(time * 4.5);
          ctx.beginPath();
          ctx.arc(0, 0, a.size * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (isReady(img)) {
        const lunge = (hitPhase > 0 && hitPhase < 0.28 && a.isUlt) ? 1.14 : 1.0;
        ctx.scale(lunge, lunge);
        ctx.rotate(Math.sin(time * 7 + i) * 0.07);
        ctx.drawImage(img, -a.size / 2, -a.size / 2, a.size, a.size);
      } else {
        drawMemeFace(ctx, sc.idx % 4, a.size * 0.34, a.isUlt ? 3 : 2, time, false);
      }
      ctx.restore();
    });

    // 6. 5 位主将专属 SSR 全屏觉醒终极特效爆发（精准还原实机大招画面！）
    if (hitPhase > 0 && hitPhase < 1.0) {
      ctx.save();
      const waveAlpha = Math.max(0, 1 - Math.pow(hitPhase, 1.25));
      ctx.globalAlpha = waveAlpha;
      // 主扩散能量冲击环
      ctx.strokeStyle = sc.color;
      ctx.lineWidth = 6.5 * waveAlpha;
      ctx.beginPath();
      ctx.arc(w * 0.5, 96, 18 + hitPhase * 165, 0, Math.PI * 2);
      ctx.stroke();

      if (sc.id === 'naiwa') {
        // 奶娃：多层金色狂笑音波弧 + 弹跳漫画词
        for (let k = 0; k < 4; k++) {
          ctx.strokeStyle = k % 2 === 0 ? '#FFE46B' : '#FFFFFF';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(w * 0.5, 114, 16 + hitPhase * 96 + k * 15, -Math.PI * 0.88, -Math.PI * 0.12);
          ctx.stroke();
        }
        ctx.font = '900 13px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#3B2010'; ctx.lineWidth = 3;
        [['哈哈哈哈!', 0.24, 62], ['一体成型!', 0.76, 68], ['奶家人!', 0.50, 44]].forEach(([txt, rx, ry], idx) => {
          const fy = ry - hitPhase * (16 + idx * 4);
          ctx.strokeText(txt, w * rx, fy);
          ctx.fillStyle = idx === 2 ? '#FFFFFF' : '#FFE46B';
          ctx.fillText(txt, w * rx, fy);
        });
      } else if (sc.id === 'doro') {
        // Doro：漫天燃烧欧润吉陨石雨 + 粉金圣光
        for (let k = 0; k < 6; k++) {
          const ox = w * (0.12 + k * 0.155);
          const oy = 18 + hitPhase * 96 + (k % 2) * 16;
          drawProjectile(ctx, { heroId: 'doro', tier: 3, isApex: true, x: ox, y: oy, angle: Math.PI / 2, spin: time * 12 + k }, time);
        }
      } else if (sc.id === 'guga') {
        // 咕嘎：金黄薯条雨 + 双侧百裂烈焰大红拳套齐轰
        for (let f = 0; f < 9; f++) {
          ctx.save();
          ctx.translate(w * (0.10 + f * 0.10), 20 + ((hitPhase * 115 + f * 24) % 95));
          ctx.rotate(f * 0.7 + time * 4);
          ctx.fillStyle = '#FFD43B';
          ctx.strokeStyle = '#9E4200';
          ctx.lineWidth = 1.2;
          ctx.fillRect(-2.5, -7, 5, 14);
          ctx.strokeRect(-2.5, -7, 5, 14);
          ctx.restore();
        }
        [-1, 1].forEach(side => {
          for (let j = 0; j < 2; j++) {
            const fx = w * 0.5 + side * (74 - hitPhase * 48 + j * 14);
            const fy = 68 + j * 22;
            drawProjectile(ctx, { heroId: 'guga', tier: 3, isApex: true, x: fx, y: fy, angle: side < 0 ? 0 : Math.PI }, time);
          }
        });
      } else if (sc.id === 'fatfish') {
        // 大肥鱼：赛博青蓝 R1 巨浪横扫 + 服务器繁忙加载环 + 大碗白饭喷涌
        const waveX = -32 + hitPhase * (w + 68);
        const wg = ctx.createLinearGradient(waveX - 42, 0, waveX + 20, 0);
        wg.addColorStop(0, 'rgba(56,189,248,0)');
        wg.addColorStop(0.65, 'rgba(56,189,248,0.55)');
        wg.addColorStop(1, 'rgba(224,247,255,0.88)');
        ctx.fillStyle = wg;
        ctx.fillRect(waveX - 42, 0, 62, wallY + 4);
        // 旋转加载环
        ctx.save();
        ctx.translate(w * 0.5, 74);
        ctx.rotate(time * 7);
        ctx.strokeStyle = '#E0F7FF';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.restore();
        for (let k = 0; k < 4; k++) {
          const rx = w * (0.18 + k * 0.21);
          const ry = 114 - hitPhase * 68 + (k % 2) * 10;
          drawProjectile(ctx, { heroId: 'fatfish', tier: 3, isApex: true, x: rx, y: ry, angle: -Math.PI / 2, spin: time * 8 + k }, time);
        }
      } else if (sc.id === 'doroguga') {
        // 咕嘎×Doro 合体双子超新星：欧润吉流星雨 + 双侧烈焰大红拳套 + 双色星环同屏爆发！
        ctx.strokeStyle = '#FFE46B';
        ctx.lineWidth = 4 * waveAlpha;
        ctx.beginPath();
        ctx.arc(w * 0.5, 86, 14 + hitPhase * 124, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 5; k++) {
          const ox = w * (0.14 + k * 0.18);
          const oy = 16 + hitPhase * 86;
          drawProjectile(ctx, { heroId: 'doro', tier: 3, isApex: true, x: ox, y: oy, angle: Math.PI / 2, spin: time * 13 + k }, time);
        }
        [-1, 1].forEach(side => {
          const fx = w * 0.5 + side * (66 - hitPhase * 42);
          drawProjectile(ctx, { heroId: 'guga', tier: 3, isApex: true, x: fx, y: 84, angle: side < 0 ? 0 : Math.PI }, time);
        });
      }
      ctx.restore();

      // 干净的高亮暴击数字
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - hitPhase * 1.15);
      ctx.font = '900 17px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#153A6E';
      const dy = 56 - hitPhase * 24;
      ctx.strokeText(sc.dmgTxt || '💥688', w * 0.52, dy);
      ctx.fillStyle = sc.dmgColor;
      ctx.fillText(sc.dmgTxt || '💥688', w * 0.52, dy);
      ctx.restore();
    }

    // 8. 镜头尾声丝滑白色光扫转场（无缝过渡到下一位主将！）
    if (wipePhase > 0) {
      ctx.save();
      const wx = -60 + wipePhase * (w + 160);
      const wg = ctx.createLinearGradient(wx - 45, 0, wx + 45, 0);
      wg.addColorStop(0, 'rgba(255,255,255,0)');
      wg.addColorStop(0.5, 'rgba(255,255,255,0.85)');
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx - 45, -6, 90, h + 12);
      ctx.restore();
    }

    ctx.restore();

    return {
      sceneLabel: sc.label,
      shortCount: `${sIdx + 1}/${DEMO_SCENES.length}`,
      progressPct: (cycleT / totalDur) * 100
    };
  }

  G.Sprites = {
    DEMO_SCENE_DUR,
    DEMO_SCENES,
    getSpriteImg,
    getTachieImg,
    preloadHeroSprites,
    preloadAllSprites,
    drawMemeFace,
    drawMoodProp,
    drawTile,
    drawAllyUnit,
    drawEnemy,
    drawCannon,
    drawProjectile,
    drawHomeCamp,
    drawHomeDemoVideo
  };
})(window);
