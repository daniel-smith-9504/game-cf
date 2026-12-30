/* ==========================================================================
   match3.js · 宾果式 7×7 消消乐核心引擎
   支持：点击/滑动交换、3消/4消(直线格)/LT消(3x3炸弹格)/5消(彩虹魔力格)、
         特效连锁引爆、障碍物机制、下落缓动、连消统计、自动提示与死局洗牌
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  class Match3Engine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.cols = G.GRID_COLS;
      this.rows = G.GRID_ROWS;
      this.grid = [];
      this.uid = 1;
      this.rng = Math.random;

      this.state = 'idle'; // 'idle' | 'swapping' | 'resolving' | 'falling' | 'paused'
      this.animTimer = 0;
      this.swapInfo = null;
      this.clearingSet = [];
      this.pendingSpecials = [];
      this.effects = [];     // 激光束 / 爆破圈 / 粒子特效
      this.floatingTexts = [];
      this.selected = null;  // { r, c }
      this.dragStart = null;
      this.hintPair = null;
      this.idleSeconds = 0;
      this.combo = 0;
      this.time = 0;
      this.awakenedSet = new Set([0]);
      this.mainHeroIdx = 0;
      this.enabled = true;

      this._bindPointer();
    }

    init(options = {}) {
      this.rng = options.rng || Math.random;
      this.awakenedSet = new Set(options.awakenedIndices || [0]);
      this.mainHeroIdx = options.mainHeroIdx || 0;
      this.state = 'idle';
      this.selected = null;
      this.dragStart = null;
      this.hintPair = null;
      this.idleSeconds = 0;
      this.combo = 0;
      this.effects = [];
      this.floatingTexts = [];
      this.enabled = true;

      this._generateInitialBoard();
      if (options.initObstacles && options.initObstacles > 0) {
        this._seedInitialObstacles(options.initObstacles);
      }
      if (options.bonusSpecials && options.bonusSpecials > 0) {
        const list = [];
        for (let i = 0; i < options.bonusSpecials; i++) {
          list.push(i % 2 === 0 ? 'lineH' : 'bomb');
        }
        this.spawnRandomSpecials(list, false);
      }
      this.resize();
      requestAnimationFrame(() => this.resize());
    }

    // 关卡开局布置宾果障碍阵（始终保留至少 1 步可消走法，真正制造前期解障压迫感！）
    _seedInitialObstacles(count) {
      const types = ['bubble', 'mystery', 'lock', 'sticker'];
      const candidates = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          // 优先放在上半与中腰区域，制造需要逐层凿开的宾果地形
          if (r <= 4) candidates.push({ r, c });
        }
      }
      candidates.sort(() => this.rng() - 0.5);
      let placed = 0;
      for (const pos of candidates) {
        if (placed >= count) break;
        const cell = this.grid[pos.r][pos.c];
        if (!cell || cell.obstacle || cell.special) continue;
        const obs = types[placed % types.length];
        cell.obstacle = obs;
        if (!this.findValidMove()) {
          cell.obstacle = null; // 防止锁死棋盘
        } else {
          placed++;
        }
      }
    }

    countObstacles() {
      let n = 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (this.grid[r] && this.grid[r][c] && this.grid[r][c].obstacle) n++;
        }
      }
      return n;
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const frame = this.canvas.parentElement;
      const sec = frame.parentElement;
      const view = global.document && global.document.getElementById('view-battle');

      // 全机型 1:1 严格正方形 7x7 棋盘自适应：
      // 1. 精准扣减顶栏、动态显隐的 Boss/联机血条、城墙栏与底栏高度；
      // 2. 短屏手机动态下调战场最小高度占比（保底 118px），让棋盘尽量铺满屏宽、杜绝左右大白边；
      // 3. fitW === fitH，所有设备每颗果冻方块严格 1:1 正方绝不压扁！
      if (view && sec) {
        const vRect = view.getBoundingClientRect();
        if (vRect.width >= 200 && vRect.height >= 340) {
          const hudEl = view.querySelector('.battle-hud-top');
          const bossEl = view.querySelector('#enemy-boss-bar');
          const rampEl = view.querySelector('.castle-rampart-bar');
          const dockEl = view.querySelector('.battle-skill-dock');
          const hudH = hudEl ? hudEl.getBoundingClientRect().height : 42;
          const bossH = (bossEl && !bossEl.classList.contains('hidden'))
            ? (bossEl.getBoundingClientRect().height + 6)
            : 0;
          const rampH = rampEl ? rampEl.getBoundingClientRect().height : 42;
          const dockH = dockEl ? dockEl.getBoundingClientRect().height : 56;
          const usableH = Math.max(240, vRect.height - hudH - bossH - rampH - dockH);

          // 矮屏(<=480px)战场占比 26.5% 优先给棋盘留宽；标准/长屏给予 31%~35% 开阔沙滩战场
          const fieldRatio = usableH < 480 ? 0.265 : (usableH < 590 ? 0.305 : 0.345);
          const minFieldH = Math.max(118, Math.min(285, Math.round(usableH * fieldRatio)));
          const availH = Math.floor(usableH - minFieldH - 4);
          const availW = Math.floor(sec.clientWidth - 8);
          const fitSize = Math.max(204, Math.min(availH, availW, 476));
          const fitW = fitSize;
          const fitH = fitSize;
          const changed = frame.style.width !== (fitW + 'px') || frame.style.height !== (fitH + 'px');
          frame.style.width = fitW + 'px';
          frame.style.height = fitH + 'px';
          if (changed && G.App && G.App.battle && G.App.battle.resize) {
            G.App.battle.resize();
          }
        }
      }

      const rect = frame.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      const isMobile = (global.innerWidth || 400) <= 520;
      const dpr = Math.min(global.devicePixelRatio || 1, isMobile ? 1.65 : 2);
      this.logicalW = w;
      this.logicalH = h;
      this.logicalSize = Math.min(w, h);
      this.padY = 0;
      this.cellW = w / this.cols;
      this.cellH = h / this.rows;
      this.cellSize = Math.min(this.cellW, this.cellH);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._dirty = true;
    }

    _makeCell(r, c, type, special = null, obstacle = null) {
      return {
        id: this.uid++,
        type,
        faceVariant: Math.floor(this.rng() * 5), // 每位角色随机展示 5 种无边框表情包，整盘共 20 张丰富表情！
        special,
        obstacle,
        x: c,
        y: r,
        targetX: c,
        targetY: r,
        scale: 1,
        alpha: 1,
        shake: 0
      };
    }

    _randType() {
      return Math.floor(this.rng() * 4);
    }

    _generateInitialBoard() {
      this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          let t;
          let tries = 0;
          do {
            t = this._randType();
            tries++;
          } while (
            tries < 20 && (
              (c >= 2 && this.grid[r][c - 1].type === t && this.grid[r][c - 2].type === t) ||
              (r >= 2 && this.grid[r - 1][c].type === t && this.grid[r - 2][c].type === t)
            )
          );
          this.grid[r][c] = this._makeCell(r, c, t);
        }
      }
      if (!this.findValidMove()) {
        this._shuffleBoard(false);
      }
    }

    // ============== 指针与手势交互 ==============
    _bindPointer() {
      const getRC = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        if (!this.logicalW || !this.cellW || !this.cellH) this.resize();
        const px = (e.clientX - rect.left) * (this.logicalW / rect.width);
        const py = (e.clientY - rect.top) * (this.logicalH / rect.height);
        const c = Math.floor(px / this.cellW);
        const r = Math.floor((py - (this.padY || 0)) / this.cellH);
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return null;
        return { r, c, px, py };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.enabled || this.state !== 'idle') return;
        const hit = getRC(e);
        if (!hit) return;
        try {
          if (this.canvas.setPointerCapture && e.pointerId != null) {
            this.canvas.setPointerCapture(e.pointerId);
          }
        } catch (err) {}
        this.idleSeconds = 0;
        this.hintPair = null;
        this._dirty = true;

        const cell = this.grid[hit.r][hit.c];
        if (!cell) return;
        if (cell.obstacle) {
          cell.shake = 0.3;
          G.Audio && G.Audio.invalid();
          return;
        }

        this.dragStart = hit;

        if (this.selected) {
          const dr = Math.abs(this.selected.r - hit.r);
          const dc = Math.abs(this.selected.c - hit.c);
          if (dr + dc === 1) {
            this.trySwap(this.selected.r, this.selected.c, hit.r, hit.c);
            this.selected = null;
            this.dragStart = null;
            return;
          } else if (dr === 0 && dc === 0) {
            this.selected = null;
            return;
          }
        }
        this.selected = { r: hit.r, c: hit.c };
        G.Audio && G.Audio.click();
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.dragStart || !this.enabled || this.state !== 'idle') return;
        const rect = this.canvas.getBoundingClientRect();
        const px = (e.clientX - rect.left) * (this.logicalW / rect.width);
        const py = (e.clientY - rect.top) * (this.logicalH / rect.height);
        const dx = px - this.dragStart.px;
        const dy = py - this.dragStart.py;
        const threshold = this.cellSize * 0.28;
        if (Math.hypot(dx, dy) >= threshold) {
          let nr = this.dragStart.r;
          let nc = this.dragStart.c;
          if (Math.abs(dx) > Math.abs(dy)) {
            nc += dx > 0 ? 1 : -1;
          } else {
            nr += dy > 0 ? 1 : -1;
          }
          if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
            this.trySwap(this.dragStart.r, this.dragStart.c, nr, nc);
          }
          this.selected = null;
          this.dragStart = null;
        }
      });

      const endDrag = () => { this.dragStart = null; };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
    }

    trySwap(r1, c1, r2, c2) {
      if (this.state !== 'idle') return;
      const a = this.grid[r1][c1];
      const b = this.grid[r2][c2];
      if (!a || !b) return;
      if (a.obstacle || b.obstacle) {
        if (a.obstacle) a.shake = 0.3;
        if (b.obstacle) b.shake = 0.3;
        G.Audio && G.Audio.invalid();
        return;
      }

      G.Audio && G.Audio.swap();
      this.combo = 0;
      this.state = 'swapping';
      this.animTimer = 0;
      this.swapInfo = { r1, c1, r2, c2, a, b, revert: false, dur: 0.13 };

      // 逻辑先交换
      this.grid[r1][c1] = b;
      this.grid[r2][c2] = a;
    }

    // ============== 消除判定 & 宾果特效合成 ==============
    _canColorMatch(cell) {
      if (!cell) return false;
      if (cell.special === 'rainbow') return false;
      // 问号盲盒、泡泡、贴纸隐藏/隔离方块，不能直接参与颜色连消；锁链格可以靠凑同色解锁！
      if (cell.obstacle && cell.obstacle !== 'lock') return false;
      return true;
    }

    _findMatches(swapAnchor) {
      const hRuns = [];
      const vRuns = [];

      // 横向扫描
      for (let r = 0; r < this.rows; r++) {
        let c = 0;
        while (c < this.cols) {
          const cell = this.grid[r][c];
          if (!this._canColorMatch(cell)) { c++; continue; }
          const t = cell.type;
          let end = c + 1;
          while (end < this.cols && this._canColorMatch(this.grid[r][end]) && this.grid[r][end].type === t) {
            end++;
          }
          if (end - c >= 3) {
            const cells = [];
            for (let k = c; k < end; k++) cells.push({ r, c: k });
            hRuns.push({ type: t, dir: 'h', len: end - c, cells });
          }
          c = end;
        }
      }

      // 纵向扫描
      for (let c = 0; c < this.cols; c++) {
        let r = 0;
        while (r < this.rows) {
          const cell = this.grid[r][c];
          if (!this._canColorMatch(cell)) { r++; continue; }
          const t = cell.type;
          let end = r + 1;
          while (end < this.rows && this._canColorMatch(this.grid[end][c]) && this.grid[end][c].type === t) {
            end++;
          }
          if (end - r >= 3) {
            const cells = [];
            for (let k = r; k < end; k++) cells.push({ r: k, c });
            vRuns.push({ type: t, dir: 'v', len: end - r, cells });
          }
          r = end;
        }
      }

      if (hRuns.length === 0 && vRuns.length === 0) return [];

      // 将交叉的横/纵消除组合并为同色团块（准确识别 L 型 / T 型 5 消）
      const allRuns = [...hRuns, ...vRuns];
      const visited = new Array(allRuns.length).fill(false);
      const clusters = [];

      const sharesCell = (runA, runB) => {
        if (runA.type !== runB.type) return false;
        for (const pa of runA.cells) {
          for (const pb of runB.cells) {
            if (pa.r === pb.r && pa.c === pb.c) return true;
          }
        }
        return false;
      };

      for (let i = 0; i < allRuns.length; i++) {
        if (visited[i]) continue;
        visited[i] = true;
        const queue = [allRuns[i]];
        const groupRuns = [allRuns[i]];
        while (queue.length) {
          const cur = queue.shift();
          for (let j = 0; j < allRuns.length; j++) {
            if (!visited[j] && sharesCell(cur, allRuns[j])) {
              visited[j] = true;
              queue.push(allRuns[j]);
              groupRuns.push(allRuns[j]);
            }
          }
        }

        const cellMap = new Map();
        let maxH = 0, maxV = 0;
        let intersectCell = null;
        const hSet = new Set();
        for (const run of groupRuns) {
          if (run.dir === 'h') {
            maxH = Math.max(maxH, run.len);
            run.cells.forEach(p => hSet.add(p.r + ',' + p.c));
          } else {
            maxV = Math.max(maxV, run.len);
          }
          run.cells.forEach(p => cellMap.set(p.r + ',' + p.c, p));
        }
        for (const run of groupRuns) {
          if (run.dir === 'v') {
            for (const p of run.cells) {
              if (hSet.has(p.r + ',' + p.c)) { intersectCell = p; break; }
            }
          }
        }

        const uniqueCells = Array.from(cellMap.values());
        // 决定生成特效格的位置（优先落手交换点或交叉点）
        let anchor = intersectCell || uniqueCells[Math.floor(uniqueCells.length / 2)];
        if (swapAnchor) {
          for (const p of uniqueCells) {
            if ((p.r === swapAnchor.r1 && p.c === swapAnchor.c1) || (p.r === swapAnchor.r2 && p.c === swapAnchor.c2)) {
              anchor = p;
              break;
            }
          }
        }

        let kind = 'three';
        let tier = 1;
        let createSpecial = null;

        if (maxH >= 5 || maxV >= 5) {
          kind = 'five';
          tier = 3;
          createSpecial = 'rainbow';
        } else if (maxH >= 3 && maxV >= 3) {
          kind = 'lt';
          tier = 2.5;
          createSpecial = 'bomb';
        } else if (maxH === 4 || maxV === 4) {
          kind = 'four';
          tier = 2;
          createSpecial = maxH === 4 ? 'lineH' : 'lineV';
        }

        clusters.push({
          type: groupRuns[0].type,
          kind,
          tier,
          createSpecial,
          anchor,
          cells: uniqueCells
        });
      }

      return clusters;
    }

    // 处理彩虹格 / 双特效格主动互换的超级联动
    _handleSpecialSwap(info) {
      const { r1, c1, r2, c2, a, b } = info; // 注意此时 a 在 (r2,c2), b 在 (r1,c1)
      const isRainbowA = a.special === 'rainbow';
      const isRainbowB = b.special === 'rainbow';
      const isSpecA = Boolean(a.special);
      const isSpecB = Boolean(b.special);

      if (!isRainbowA && !isRainbowB && !(isSpecA && isSpecB)) return false;

      const clearMap = new Map();
      const addKey = (r, c) => {
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols && this.grid[r][c]) {
          clearMap.set(r + ',' + c, { r, c });
        }
      };

      let heroType = a.type;
      let eventKind = 'rainbow';

      let calloutKind = 'rainbow';
      if (isRainbowA && isRainbowB) {
        // 双彩虹：全屏清盘！
        calloutKind = 'double_rainbow';
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) addKey(r, c);
        }
        heroType = this.mainHeroIdx;
        this._addEffect('flash', 3, 3, '#FFE066');
        this._addFloatText(3.5, 3.5, '🌈 双彩虹全屏清盘!!', '#FFE46B');
      } else if (isRainbowA || isRainbowB) {
        // 彩虹 + 任意方块：清除全场同色并召唤大军！
        calloutKind = 'rainbow';
        const target = isRainbowA ? b : a;
        heroType = target.type;
        addKey(r1, c1);
        addKey(r2, c2);
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const cell = this.grid[r][c];
            if (cell && cell.type === heroType) {
              addKey(r, c);
              this._addEffect('beam', r, c, G.TILE_COLORS[heroType].color);
            }
          }
        }
        this._addFloatText(c2 + 0.5, r2 + 0.5, '🌈 彩虹大军压境!!', '#FFE46B');
      } else {
        // 双普通特效交换（直线+炸弹 / 双直线 / 双炸弹）→ 3行3列十字巨爆！
        eventKind = 'super_combo';
        calloutKind = 'super_combo';
        for (let dr = -1; dr <= 1; dr++) {
          for (let c = 0; c < this.cols; c++) addKey(r2 + dr, c);
        }
        for (let dc = -1; dc <= 1; dc++) {
          for (let r = 0; r < this.rows; r++) addKey(r, c2 + dc);
        }
        this._addEffect('lineH', r2, c2, '#FFD43B');
        this._addEffect('lineV', r2, c2, '#FFD43B');
        this._addFloatText(c2 + 0.5, r2 + 0.5, '💥 超级十字爆破!!', '#FF922B');
      }

      this.combo++;
      G.Audio && G.Audio.boardCallout && G.Audio.boardCallout(calloutKind, this.combo);
      this._expandAndResolve(clearMap, [], [{
        type: heroType,
        kind: eventKind,
        tier: 3,
        col: c2,
        count: clearMap.size,
        triggerUlt: isRainbowA || isRainbowB,
        colsHit: Array.from(new Set(Array.from(clearMap.values()).map(p => p.c)))
      }]);
      return true;
    }

    _resolveBoard(swapAnchor = null) {
      const clusters = this._findMatches(swapAnchor);
      if (clusters.length === 0) {
        this.state = 'idle';
        if (this.combo > 0 && this.cb.onTurnEnd) {
          this.cb.onTurnEnd(this.combo);
        }
        this.combo = 0;
        if (!this.findValidMove()) {
          this._shuffleBoard(true);
        }
        return false;
      }

      this.combo++;
      const clearMap = new Map();
      const pendingSpecials = [];
      const battleEvents = [];

      for (const cl of clusters) {
        for (const p of cl.cells) {
          clearMap.set(p.r + ',' + p.c, p);
        }
        if (cl.createSpecial) {
          pendingSpecials.push({
            r: cl.anchor.r,
            c: cl.anchor.c,
            type: cl.type,
            special: cl.createSpecial
          });
        }
        const label = cl.kind === 'five' ? '5消 终极觉醒!!'
                    : cl.kind === 'lt'   ? 'L/T消 爆破重装!'
                    : cl.kind === 'four' ? '4消 强化出击!'
                    : (this.combo >= 2 ? `COMBO ×${this.combo}!` : '');
        if (label) {
          const colTint = cl.tier >= 3 ? '#FFE46B' : (cl.tier >= 2 ? '#8CE99A' : '#FFF');
          this._addFloatText(cl.anchor.c + 0.5, cl.anchor.r + 0.4, label, colTint);
        }
        battleEvents.push({
          type: cl.type,
          kind: cl.kind,
          tier: cl.tier,
          col: cl.anchor.c,
          count: cl.cells.length,
          triggerUlt: cl.kind === 'five',
          colsHit: Array.from(new Set(cl.cells.map(p => p.c)))
        });
      }

      const maxTier = Math.max(...clusters.map(c => c.tier));
      G.Audio && G.Audio.match(this.combo, maxTier);
      // 为棋盘消除文字旁白（5消/L-T消/4消/Combo/3消）同步触发专属音效 + 真人旁白播报！
      const topCallout = clusters.some(c => c.kind === 'five') ? 'five'
                       : clusters.some(c => c.kind === 'lt')   ? 'lt'
                       : clusters.some(c => c.kind === 'four') ? 'four'
                       : (this.combo >= 2 ? 'combo' : 'three');
      const spokenThree = G.Audio && G.Audio.boardCallout ? G.Audio.boardCallout(topCallout, this.combo) : null;
      if (topCallout === 'three' && spokenThree && clusters[0]) {
        this._addFloatText(clusters[0].anchor.c + 0.5, clusters[0].anchor.r + 0.4, spokenThree, '#FFF399');
      }
      this._expandAndResolve(clearMap, pendingSpecials, battleEvents);
      return true;
    }

    // 连锁引爆棋盘上已有的宾果特效格 + 清除周边障碍物
    _expandAndResolve(clearMap, pendingSpecials, battleEvents) {
      const processedSpecials = new Set();
      const queue = Array.from(clearMap.values());
      const extraSpecialBursts = [];

      const pushCell = (r, c) => {
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
        const cell = this.grid[r][c];
        if (!cell) return;
        const key = r + ',' + c;
        if (!clearMap.has(key)) {
          clearMap.set(key, { r, c });
          queue.push({ r, c });
        }
      };

      while (queue.length) {
        const { r, c } = queue.shift();
        const key = r + ',' + c;
        const cell = this.grid[r][c];
        if (!cell || !cell.special || processedSpecials.has(key)) continue;
        processedSpecials.add(key);

        if (cell.special === 'lineH') {
          this._addEffect('lineH', r, c, G.TILE_COLORS[cell.type].color);
          for (let cc = 0; cc < this.cols; cc++) pushCell(r, cc);
          extraSpecialBursts.push({ type: cell.type, col: c, kind: 'lineBurst', tier: 2 });
        } else if (cell.special === 'lineV') {
          this._addEffect('lineV', r, c, G.TILE_COLORS[cell.type].color);
          for (let rr = 0; rr < this.rows; rr++) pushCell(rr, c);
          extraSpecialBursts.push({ type: cell.type, col: c, kind: 'lineBurst', tier: 2 });
        } else if (cell.special === 'bomb') {
          this._addEffect('bomb', r, c, '#FF922B');
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) pushCell(r + dr, c + dc);
          }
          extraSpecialBursts.push({ type: cell.type, col: c, kind: 'bombBurst', tier: 2.5 });
        } else if (cell.special === 'rainbow') {
          const targetType = this._randType();
          this._addEffect('flash', r, c, '#FFE066');
          for (let rr = 0; rr < this.rows; rr++) {
            for (let cc = 0; cc < this.cols; cc++) {
              if (this.grid[rr][cc] && this.grid[rr][cc].type === targetType) pushCell(rr, cc);
            }
          }
          extraSpecialBursts.push({ type: targetType, col: c, kind: 'rainbowBurst', tier: 3 });
        }
      }

      if (extraSpecialBursts.length > 0) {
        G.Audio && G.Audio.specialBurst();
      }

      // 检查并击碎相邻格上的宾果障碍物（问号盲盒、泡泡、404贴纸、锁链）
      let obstaclesBroken = 0;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const { r, c } of clearMap.values()) {
        const selfCell = this.grid[r][c];
        if (selfCell && selfCell.obstacle) {
          selfCell.obstacle = null;
          obstaclesBroken++;
          this._spawnParticles(c + 0.5, r + 0.5, '#FFE066', 7);
        }
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) continue;
          const nb = this.grid[nr][nc];
          if (nb && nb.obstacle && !clearMap.has(nr + ',' + nc)) {
            nb.obstacle = null;
            nb.shake = 0.25;
            obstaclesBroken++;
            this._spawnParticles(nc + 0.5, nr + 0.5, '#FFFFFF', 8);
          }
        }
      }
      if (obstaclesBroken > 0) {
        G.Audio && G.Audio.obstacleBreak();
      }

      // 产生消除粒子
      for (const { r, c } of clearMap.values()) {
        const cell = this.grid[r][c];
        if (cell) {
          this._spawnParticles(c + 0.5, r + 0.5, G.TILE_COLORS[cell.type].color, 6);
        }
      }

      this.clearingSet = Array.from(clearMap.values());
      this.pendingSpecials = pendingSpecials;
      this.state = 'resolving';
      this.animTimer = 0;

      if (this.cb.onMatchResolved) {
        this.cb.onMatchResolved({
          events: [...battleEvents, ...extraSpecialBursts],
          totalCleared: this.clearingSet.length,
          combo: this.combo,
          obstaclesBroken
        });
      }
    }

    _applyGravity() {
      // 1. 移除已消除的格，并在指定位置保留新合成的宾果特效格
      const keepMap = new Map();
      for (const sp of this.pendingSpecials) {
        keepMap.set(sp.r + ',' + sp.c, sp);
      }

      for (const { r, c } of this.clearingSet) {
        const key = r + ',' + c;
        if (keepMap.has(key)) {
          const sp = keepMap.get(key);
          const newCell = this._makeCell(r, c, sp.type, sp.special, null);
          newCell.scale = 1.32;
          this.grid[r][c] = newCell;
        } else {
          this.grid[r][c] = null;
        }
      }
      this.clearingSet = [];
      this.pendingSpecials = [];

      // 2. 每列重力下落与顶部新方块补位
      for (let c = 0; c < this.cols; c++) {
        let writeRow = this.rows - 1;
        for (let r = this.rows - 1; r >= 0; r--) {
          if (this.grid[r][c]) {
            const cell = this.grid[r][c];
            if (writeRow !== r) {
              this.grid[writeRow][c] = cell;
              this.grid[r][c] = null;
            }
            cell.targetX = c;
            cell.targetY = writeRow;
            writeRow--;
          }
        }
        let spawnOffset = 1;
        for (let r = writeRow; r >= 0; r--) {
          const cell = this._makeCell(-spawnOffset, c, this._randType());
          cell.targetX = c;
          cell.targetY = r;
          this.grid[r][c] = cell;
          spawnOffset++;
        }
      }

      this.state = 'falling';
      this.animTimer = 0;
    }

    // ============== 提示查找 & 死局洗牌 ==============
    findValidMove() {
      const testSwap = (r1, c1, r2, c2) => {
        const a = this.grid[r1][c1];
        const b = this.grid[r2][c2];
        if (!a || !b || a.obstacle || b.obstacle) return false;
        if (a.special === 'rainbow' || b.special === 'rainbow') return true;
        if (a.special && b.special) return true;
        this.grid[r1][c1] = b;
        this.grid[r2][c2] = a;
        const ok = this._hasQuickMatchAt(r1, c1) || this._hasQuickMatchAt(r2, c2);
        this.grid[r1][c1] = a;
        this.grid[r2][c2] = b;
        return ok;
      };

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (c + 1 < this.cols && testSwap(r, c, r, c + 1)) return [{ r, c }, { r, c: c + 1 }];
          if (r + 1 < this.rows && testSwap(r, c, r + 1, c)) return [{ r, c }, { r: r + 1, c }];
        }
      }
      return null;
    }

    _hasQuickMatchAt(r, c) {
      const cell = this.grid[r][c];
      if (!this._canColorMatch(cell)) return false;
      const t = cell.type;
      let hc = 1;
      for (let i = c - 1; i >= 0 && this._canColorMatch(this.grid[r][i]) && this.grid[r][i].type === t; i--) hc++;
      for (let i = c + 1; i < this.cols && this._canColorMatch(this.grid[r][i]) && this.grid[r][i].type === t; i++) hc++;
      if (hc >= 3) return true;
      let vc = 1;
      for (let i = r - 1; i >= 0 && this._canColorMatch(this.grid[i][c]) && this.grid[i][c].type === t; i--) vc++;
      for (let i = r + 1; i < this.rows && this._canColorMatch(this.grid[i][c]) && this.grid[i][c].type === t; i++) vc++;
      return vc >= 3;
    }

    showHint() {
      const pair = this.findValidMove();
      if (pair) {
        this.hintPair = pair;
        G.Audio && G.Audio.click();
        return true;
      }
      this._shuffleBoard(true);
      return false;
    }

    _shuffleBoard(notify) {
      const freeCells = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && !cell.obstacle) freeCells.push(cell);
        }
      }
      // 如果被障碍堵死太多，先帮玩家清掉 2 个障碍防止死局
      if (freeCells.length < 12) {
        this.clearObstacles(3);
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const cell = this.grid[r][c];
            if (cell && !cell.obstacle && !freeCells.includes(cell)) freeCells.push(cell);
          }
        }
      }
      for (let attempt = 0; attempt < 15; attempt++) {
        for (let i = freeCells.length - 1; i > 0; i--) {
          const j = Math.floor(this.rng() * (i + 1));
          const tmp = freeCells[i].type;
          freeCells[i].type = freeCells[j].type;
          freeCells[j].type = tmp;
        }
        if (this._findMatches().length === 0 && this.findValidMove()) break;
      }
      if (notify) {
        this._addFloatText(3.5, 3.5, '🔀 自动洗牌！', '#FFE46B');
        G.Audio && G.Audio.boardCallout && G.Audio.boardCallout('shuffle', 1);
      }
    }

    // ============== 外部技能卡 / Boss 干扰接口 ==============
    injectObstacle(type, count = 2) {
      const types = ['mystery', 'lock', 'bubble', 'sticker'];
      const candidates = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && !cell.obstacle && !cell.special) candidates.push({ r, c, cell });
        }
      }
      let placed = 0;
      for (let i = 0; i < count && candidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const pick = candidates.splice(idx, 1)[0];
        const obsType = type === 'random' ? types[Math.floor(Math.random() * types.length)] : type;
        pick.cell.obstacle = obsType;
        pick.cell.shake = 0.45;
        this._spawnParticles(pick.c + 0.5, pick.r + 0.5, '#FF6B6B', 9);
        placed++;
      }
      if (placed > 0) {
        G.Audio && G.Audio.garbageIncoming();
        this._addFloatText(3.5, 2.2, `⚠️ 遭到干扰 +${placed}障碍!`, '#FF8787');
      }
      return placed;
    }

    // Boss 专属阵型锁盘技能（横排封锁 / 十字盲盒 / 中心围城 / 边缘锁死）
    injectObstaclePattern(pattern, obsType = 'lock', label = '⚠️ Boss 锁盘攻击!') {
      const types = ['mystery', 'lock', 'bubble', 'sticker'];
      const coords = [];
      if (pattern === 'row') {
        const rr = 1 + Math.floor(Math.random() * (this.rows - 2));
        for (let c = 1; c < this.cols - 1; c++) coords.push([rr, c]);
        this._addEffect('lineH', rr, 3, '#FF3B5C');
      } else if (pattern === 'cross') {
        const cr = 2 + Math.floor(Math.random() * 3);
        const cc = 2 + Math.floor(Math.random() * 3);
        coords.push([cr, cc], [cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]);
        this._addEffect('bomb', cr, cc, '#FF5C6C');
      } else if (pattern === 'box3x3') {
        coords.push([2, 2], [2, 4], [3, 3], [4, 2], [4, 4]);
        this._addEffect('bomb', 3, 3, '#F59E0B');
      } else if (pattern === 'edges') {
        coords.push([0, 0], [0, 6], [6, 0], [6, 6], [5, 3]);
        this._addEffect('flash', 3, 3, '#FF3B5C');
      }

      let placed = 0;
      for (const [r, c] of coords) {
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
        const cell = this.grid[r][c];
        if (!cell || cell.obstacle || cell.special) continue;
        const t = obsType === 'random' ? types[Math.floor(Math.random() * types.length)] : obsType;
        cell.obstacle = t;
        cell.shake = 0.5;
        this._spawnParticles(c + 0.5, r + 0.5, '#FF5C6C', 10);
        placed++;
      }
      if (placed === 0) {
        placed = this.injectObstacle(obsType, 3);
      } else {
        G.Audio && G.Audio.garbageIncoming();
        this._addFloatText(3.5, 2.6, label, '#FFE46B');
      }
      if (!this.findValidMove()) this._shuffleBoard(true);
      return placed;
    }

    // 大肥鱼 Boss 半血狂暴专属：吞噬玩家棋盘上的特效格并变成「服务器繁忙锁」！
    devourSpecials(maxCount = 2) {
      let eaten = 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && cell.special && eaten < maxCount) {
            cell.special = null;
            cell.obstacle = 'lock';
            cell.shake = 0.55;
            this._spawnParticles(c + 0.5, r + 0.5, '#38BDF8', 12);
            eaten++;
          }
        }
      }
      if (eaten > 0) {
        this._addFloatText(3.5, 3.0, `🍚 特效格被偷吃 ×${eaten}!!`, '#74C0FC');
      }
      return eaten;
    }

    clearObstacles(maxCount = 99) {
      let cleared = 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && cell.obstacle && cleared < maxCount) {
            cell.obstacle = null;
            cell.scale = 1.25;
            this._spawnParticles(c + 0.5, r + 0.5, '#74C0FC', 10);
            cleared++;
          }
        }
      }
      if (cleared > 0) G.Audio && G.Audio.obstacleBreak();
      return cleared;
    }

    spawnRandomSpecials(specialList, withText = true) {
      const candidates = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && !cell.obstacle && !cell.special) candidates.push({ r, c, cell });
        }
      }
      let made = 0;
      for (const sp of specialList) {
        if (!candidates.length) break;
        const idx = Math.floor(Math.random() * candidates.length);
        const pick = candidates.splice(idx, 1)[0];
        pick.cell.special = sp;
        pick.cell.scale = 1.38;
        this._spawnParticles(pick.c + 0.5, pick.r + 0.5, '#FFE066', 10);
        made++;
      }
      if (withText && made > 0) {
        this._addFloatText(3.5, 3.5, '👍 一键三连特效注入!', '#FFE46B');
        G.Audio && G.Audio.boardCallout && G.Audio.boardCallout('skill', 1);
      }
      return made;
    }

    convertLeastColorTo(targetType = 'most') {
      const counts = [0, 0, 0, 0];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && !cell.obstacle) counts[cell.type]++;
        }
      }
      let resolvedTarget = targetType;
      if (targetType === 'most') {
        let best = 0, maxVal = -1;
        for (let t = 0; t < 4; t++) {
          if (counts[t] > maxVal) { maxVal = counts[t]; best = t; }
        }
        resolvedTarget = best;
      }
      let leastType = -1;
      let minVal = 999;
      for (let t = 0; t < 4; t++) {
        if (t === resolvedTarget) continue;
        if (counts[t] > 0 && counts[t] < minVal) {
          minVal = counts[t];
          leastType = t;
        }
      }
      if (leastType < 0) return 0;
      let changed = 0;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (cell && !cell.obstacle && cell.type === leastType) {
            cell.type = resolvedTarget;
            cell.scale = 1.32;
            this._spawnParticles(c + 0.5, r + 0.5, G.TILE_COLORS[resolvedTarget].color, 7);
            changed++;
          }
        }
      }
      this._addFloatText(3.5, 3.5, '📦 橘子批发全员染色!!', '#FF9EC0');
      G.Audio && G.Audio.boardCallout && G.Audio.boardCallout('skill', 2);
      if (this.state === 'idle') {
        this._resolveBoard(null);
      }
      return changed;
    }

    // ============== 视觉特效辅助 ==============
    _addEffect(kind, r, c, color) {
      this._dirty = true;
      this.effects.push({ kind, r, c, color, life: 0.32, maxLife: 0.32 });
    }

    _spawnParticles(gx, gy, color, count) {
      const budget = Math.max(0, 90 - this.effects.length);
      const n = Math.min(count, budget);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 2.8;
        this.effects.push({
          kind: 'particle',
          x: gx, y: gy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 3 + Math.random() * 4,
          life: 0.35 + Math.random() * 0.2,
          maxLife: 0.55
        });
      }
      this._dirty = true;
    }

    _addFloatText(gx, gy, text, color = '#FFF') {
      this.floatingTexts.push({ x: gx, y: gy, text, color, life: 0.95, maxLife: 0.95 });
    }

    // ============== 每帧更新与渲染 ==============
    update(dt) {
      this.time += dt;

      // 更新粒子与特效
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const ef = this.effects[i];
        ef.life -= dt;
        if (ef.kind === 'particle') {
          ef.x += ef.vx * dt;
          ef.y += ef.vy * dt;
          ef.vy += 4.5 * dt;
        }
        if (ef.life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 0.75 * dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      // 缩放与抖动恢复
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (!cell) continue;
          if (cell.shake > 0) cell.shake = Math.max(0, cell.shake - dt);
          if (this.state !== 'resolving' && Math.abs(cell.scale - 1) > 0.01) {
            cell.scale += (1 - cell.scale) * Math.min(1, dt * 12);
          }
        }
      }

      if (this.state === 'idle') {
        this.idleSeconds += dt;
        // 12 秒无操作自动提示（符合 10-15 秒想不出来给提示的需求！）
        if (this.idleSeconds >= 12.0 && !this.hintPair) {
          this.hintPair = this.findValidMove();
          if (this.hintPair) {
            this._addFloatText(3.5, 0.8, '💡 试试交换发光方块！', '#FFE46B');
            G.Audio && G.Audio.boardCallout && G.Audio.boardCallout('hint', 1);
          }
        }
      } else if (this.state === 'swapping') {
        this.animTimer += dt;
        const s = this.swapInfo;
        const p = Math.min(1, this.animTimer / s.dur);
        if (!s.revert) {
          s.a.x = s.c1 + (s.c2 - s.c1) * p;
          s.a.y = s.r1 + (s.r2 - s.r1) * p;
          s.b.x = s.c2 + (s.c1 - s.c2) * p;
          s.b.y = s.r2 + (s.r1 - s.r2) * p;
          if (p >= 1) {
            s.a.x = s.c2; s.a.y = s.r2;
            s.b.x = s.c1; s.b.y = s.r1;
            if (this._handleSpecialSwap(s)) {
              this.swapInfo = null;
            } else if (!this._resolveBoard(s)) {
              // 无效交换回弹
              G.Audio && G.Audio.invalid();
              this.grid[s.r1][s.c1] = s.a;
              this.grid[s.r2][s.c2] = s.b;
              s.revert = true;
              this.animTimer = 0;
              this.state = 'swapping';
            } else {
              this.swapInfo = null;
            }
          }
        } else {
          s.a.x = s.c2 + (s.c1 - s.c2) * p;
          s.a.y = s.r2 + (s.r1 - s.r2) * p;
          s.b.x = s.c1 + (s.c2 - s.c1) * p;
          s.b.y = s.r1 + (s.r2 - s.r1) * p;
          if (p >= 1) {
            s.a.x = s.c1; s.a.y = s.r1;
            s.b.x = s.c2; s.b.y = s.r2;
            this.swapInfo = null;
            this.state = 'idle';
          }
        }
      } else if (this.state === 'resolving') {
        this.animTimer += dt;
        const p = Math.min(1, this.animTimer / 0.16);
        for (const { r, c } of this.clearingSet) {
          const cell = this.grid[r][c];
          if (cell) {
            cell.scale = 1 + 0.25 * Math.sin(p * Math.PI) - p * 0.85;
            cell.alpha = Math.max(0, 1 - p);
          }
        }
        if (p >= 1) {
          this._applyGravity();
        }
      } else if (this.state === 'falling') {
        let moving = false;
        const fallSpeed = 16.5;
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const cell = this.grid[r][c];
            if (!cell) continue;
            if (cell.y < cell.targetY) {
              cell.y = Math.min(cell.targetY, cell.y + fallSpeed * dt);
              if (cell.y < cell.targetY) moving = true;
              else cell.scale = 1.12; // 落地Q弹挤压
            }
            cell.x = cell.targetX;
          }
        }
        if (!moving) {
          this._resolveBoard(null);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const cw = this.cellW || this.cellSize;
      const ch = this.cellH || this.cellSize;
      const cs = this.cellSize;
      const lw = this.logicalW || this.logicalSize;
      const lh = this.logicalH || this.logicalSize;
      const padY = this.padY || 0;
      if (!ctx || !lw || !lh) return;

      // 智能静止/低频脉动节流：棋盘未操作且无特效时跳过重复重绘，大幅降低手机 GPU 负载！
      const isAnimating = this.state !== 'idle' || this.effects.length > 0 || this.floatingTexts.length > 0;
      if (!isAnimating && !this._dirty) {
        let hasPulse = Boolean(this.selected || this.hintPair);
        let hasMotion = false;
        for (let r = 0; r < this.rows && !hasMotion; r++) {
          const row = this.grid[r];
          if (!row) continue;
          for (let c = 0; c < this.cols; c++) {
            const cell = row[c];
            if (!cell) continue;
            if (cell.shake > 0 || Math.abs(cell.scale - 1) > 0.012) { hasMotion = true; break; }
            if (cell.special) hasPulse = true;
          }
        }
        if (!hasMotion) {
          if (!hasPulse) {
            // 纯静态待机时仅每 ~0.45s 补刷一次（兜底图片刚解码完成）
            if ((this.time - (this._lastRenderTime || 0)) < 0.45) return;
          } else if ((this.time - (this._lastRenderTime || 0)) < 0.05) {
            // 仅特效/选中微弱脉动时用 20fps 顺滑省电渲染
            return;
          }
        }
      }
      this._dirty = false;
      this._lastRenderTime = this.time;

      // 透明画布：彻底去掉格纹背景底，纯表情包形象全宽饱满排布在城墙下方！
      ctx.clearRect(0, 0, lw, lh);

      // 绘制所有方块（先画普通格，最后再把选中格置顶渲染，确保选中高亮果冻框绝对不被相邻格挡住！）
      let deferredSelected = null;
      const drawOneCell = (r, c, cell, isSel) => {
        const shakeX = cell.shake > 0 ? Math.sin(this.time * 55) * 3.5 : 0;
        const cx = (cell.x + 0.5) * cw + shakeX;
        const cy = padY + (cell.y + 0.5) * ch;

        ctx.save();
        ctx.globalAlpha = cell.alpha;
        ctx.translate(cx, cy);
        const selBoost = isSel ? 1.11 + Math.sin(this.time * 10) * 0.03 : 1;
        ctx.scale(cell.scale * selBoost, cell.scale * selBoost);

        G.Sprites.drawTile(ctx, cs, cell, this.time, {
          isSelected: isSel,
          mainHeroIdx: this.mainHeroIdx,
          cellW: cw,
          cellH: ch
        });
        ctx.restore();
      };

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cell = this.grid[r][c];
          if (!cell) continue;
          const isSel = Boolean(this.selected && this.selected.r === r && this.selected.c === c);
          if (isSel) {
            deferredSelected = { r, c, cell };
            continue;
          }
          drawOneCell(r, c, cell, false);
        }
      }
      if (deferredSelected) {
        drawOneCell(deferredSelected.r, deferredSelected.c, deferredSelected.cell, true);
      }

      // 12 秒自动/手动提示：绘制在果冻方块上层的脉冲高光圆角框 + 双向提示线
      if (this.hintPair && this.state === 'idle') {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);
        const jw = cw * 0.92;
        const jh = ch * 0.92;
        const jRad = Math.max(8, Math.min(jw, jh) * 0.22);
        const drawRRect = (x, y, w, h, r) => {
          const rr = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + rr, y);
          ctx.arcTo(x + w, y, x + w, y + h, rr);
          ctx.arcTo(x + w, y + h, x, y + h, rr);
          ctx.arcTo(x, y + h, x, y, rr);
          ctx.arcTo(x, y, x + w, y, rr);
          ctx.closePath();
        };
        ctx.save();
        for (const p of this.hintPair) {
          const hx = (p.c + 0.5) * cw - jw / 2 - 1.5;
          const hy = padY + (p.r + 0.5) * ch - jh / 2 - 1.5;
          drawRRect(hx, hy, jw + 3, jh + 3, jRad + 2);
          ctx.strokeStyle = `rgba(255, 107, 0, ${0.72 + pulse * 0.28})`;
          ctx.lineWidth = 4.2;
          ctx.stroke();
          drawRRect(hx + 1, hy + 1, jw + 1, jh + 1, jRad + 1);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 + pulse * 0.25})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        const p0 = this.hintPair[0], p1 = this.hintPair[1];
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo((p0.c + 0.5) * cw, padY + (p0.r + 0.5) * ch);
        ctx.lineTo((p1.c + 0.5) * cw, padY + (p1.r + 0.5) * ch);
        ctx.stroke();
        ctx.strokeStyle = '#FF6B00';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }

      // 绘制激光束/爆破圈/粒子特效
      for (const ef of this.effects) {
        const ratio = Math.max(0, ef.life / ef.maxLife);
        ctx.save();
        ctx.globalAlpha = ratio;
        if (ef.kind === 'lineH') {
          ctx.fillStyle = ef.color;
          ctx.fillRect(0, padY + (ef.r + 0.22) * ch, lw, ch * 0.56);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, padY + (ef.r + 0.4) * ch, lw, ch * 0.2);
        } else if (ef.kind === 'lineV') {
          ctx.fillStyle = ef.color;
          ctx.fillRect((ef.c + 0.22) * cw, 0, cw * 0.56, lh);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect((ef.c + 0.4) * cw, 0, cw * 0.2, lh);
        } else if (ef.kind === 'bomb') {
          ctx.beginPath();
          ctx.arc((ef.c + 0.5) * cw, padY + (ef.r + 0.5) * ch, cs * (1.85 - ratio * 0.7), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 169, 77, 0.55)';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#FFE066';
          ctx.stroke();
        } else if (ef.kind === 'flash' || ef.kind === 'beam') {
          ctx.beginPath();
          ctx.arc((ef.c + 0.5) * cw, padY + (ef.r + 0.5) * ch, cs * (1.2 - ratio * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = ef.color;
          ctx.fill();
        } else if (ef.kind === 'particle') {
          ctx.fillStyle = ef.color;
          ctx.beginPath();
          ctx.arc(ef.x * cw, padY + ef.y * ch, ef.size * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 消除提示飘字（深海蓝卡通双描边 + Q弹弹出缩放）
      for (const ft of this.floatingTexts) {
        const ratio = Math.max(0, ft.life / ft.maxLife);
        const age = 1 - ratio;
        const popScale = age < 0.18 ? (0.72 + (age / 0.18) * 0.40) : (age < 0.34 ? (1.12 - ((age - 0.18) / 0.16) * 0.12) : 1.0);
        const tx = Math.max(72, Math.min(lw - 72, ft.x * cw));
        const ty = Math.max(22, padY + ft.y * ch);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = Math.min(1, ratio * 1.45);
        ctx.font = '900 16px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeText(ft.text, 0, 0);
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = '#163661';
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      }
    }
  }

  G.Match3Engine = Match3Engine;
})(window);
