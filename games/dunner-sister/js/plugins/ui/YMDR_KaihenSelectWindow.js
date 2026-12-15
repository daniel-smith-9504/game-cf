/*:
 * @target MZ
 * @plugindesc 常識改変選択ウィンドウプラグイン
 * @author yumidora
 *
 * @help YMDR_KaihenSelectWindow.js
 *
 * このプラグインは常識改変選択ウィンドウを提供する。
 * スキルツリー形式で取得可能な常識改変を選択してkaihenPtで取得できる。
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_KaihenSelectWindow");
  }

  const KaihenManager = LifeSim.require("KaihenManager");
  const Stats = LifeSim.require("Stats");

  // --------------------------------------------------
  // Layout constants
  // --------------------------------------------------
  const NODE_WIDTH  = 200;
  const NODE_HEIGHT = 64;
  const H_GAP       = 60;   // レベル間の水平間隔
  const V_GAP       = 16;   // 同レベルノード間の垂直間隔
  const PADDING     = 16;   // コンテンツ余白

  function toOrderNumber(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return Number.MAX_SAFE_INTEGER;
    }
    return value;
  }

  function sortKaihenByOrder(a, b) {
    const orderDiff = toOrderNumber(a.order) - toOrderNumber(b.order);
    if (orderDiff !== 0) return orderDiff;
    return String(a.id).localeCompare(String(b.id));
  }

  // --------------------------------------------------
  // Window_LifeSimKaihenSelect
  // --------------------------------------------------
  function Window_LifeSimKaihenSelect() {
    this.initialize(...arguments);
  }

  Window_LifeSimKaihenSelect.prototype = Object.create(Window_Selectable.prototype);
  Window_LifeSimKaihenSelect.prototype.constructor = Window_LifeSimKaihenSelect;

  Window_LifeSimKaihenSelect.prototype.initialize = function(rect) {
    this._kaihenNodes = [];
    this._selectedIndex = -1;
    this._treeContentWidth = 0;
    this._treeContentHeight = 0;
    Window_Selectable.prototype.initialize.call(this, rect);
    this.opacity = 170;
    this.backOpacity = 110;
    this.buildKaihenTree();
  };

  // 外側ウィンドウ枠を描画しない
  Window_LifeSimKaihenSelect.prototype._refreshFrame = function() {
  };

  // ==========================================================
  // Tree layout
  // ==========================================================

  /**
   * ツリー構造を構築しノード位置を計算する。
   * レベル（深さ）ごとに左→右、同レベル内は上→下に配置。
   */
  Window_LifeSimKaihenSelect.prototype.buildKaihenTree = function() {
    const allKaihen = KaihenManager.getAll();
    this._kaihenNodes = [];

    if (allKaihen.length === 0) return;

    // --- レベル算出 ---
    const levelCache = new Map();
    const calcLevel = (k) => {
      if (levelCache.has(k.id)) return levelCache.get(k.id);
      if (!k.requires || k.requires.length === 0) {
        levelCache.set(k.id, 0);
        return 0;
      }
      let max = 0;
      k.requires.forEach(reqId => {
        const req = allKaihen.find(x => x.id === reqId);
        if (req) max = Math.max(max, calcLevel(req) + 1);
      });
      levelCache.set(k.id, max);
      return max;
    };
    allKaihen.forEach(k => calcLevel(k));

    // --- レベル別グルーピング ---
    const levels = new Map();
    allKaihen.forEach(k => {
      const lv = levelCache.get(k.id);
      if (!levels.has(lv)) levels.set(lv, []);
      levels.get(lv).push(k);
    });

    const sortedLevels = Array.from(levels.keys()).sort((a, b) => a - b);

    // --- 子孫情報でソート＆高さ割り当て ---
    const childrenMap = new Map();
    allKaihen.forEach(k => {
      (k.requires || []).forEach(reqId => {
        if (!childrenMap.has(reqId)) childrenMap.set(reqId, []);
        childrenMap.get(reqId).push(k);
      });
    });

    const descendantCount = new Map();
    const countDescendants = (id) => {
      if (descendantCount.has(id)) return descendantCount.get(id);
      const children = childrenMap.get(id) || [];
      let count = children.length;
      children.forEach(c => { count += countDescendants(c.id); });
      descendantCount.set(id, count);
      return count;
    };
    allKaihen.forEach(k => countDescendants(k.id));

    // 親間隔用: 子孫の総数ではなく、各世代の最大ノード数で縦幅を決める
    const maxGenerationBreadthCache = new Map();
    const calcMaxGenerationBreadth = (rootId) => {
      if (maxGenerationBreadthCache.has(rootId)) {
        return maxGenerationBreadthCache.get(rootId);
      }

      const visited = new Set([rootId]);
      let frontier = [rootId];
      let maxBreadth = 0;

      while (frontier.length > 0) {
        const next = [];
        const nextSet = new Set();

        frontier.forEach(parentId => {
          const children = childrenMap.get(parentId) || [];
          children.forEach(child => {
            if (visited.has(child.id) || nextSet.has(child.id)) return;
            nextSet.add(child.id);
            next.push(child.id);
          });
        });

        if (next.length === 0) break;

        maxBreadth = Math.max(maxBreadth, next.length);
        next.forEach(id => visited.add(id));
        frontier = next;
      }

      const result = Math.max(1, maxBreadth);
      maxGenerationBreadthCache.set(rootId, result);
      return result;
    };

    const nodeMap = new Map();

    // --- レベル 0 配置 ---
    if (levels.has(0)) {
      const roots = levels.get(0);
      // JSON定義の order を最優先で適用
      roots.sort(sortKaihenByOrder);

      let currentY = PADDING;
      roots.forEach(k => {
        const subtreeSize = calcMaxGenerationBreadth(k.id) + 1;
        const node = {
          kaihen: k,
          x: PADDING,
          y: currentY,
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          level: 0,
        };
        this._kaihenNodes.push(node);
        nodeMap.set(k.id, node);
        currentY += subtreeSize * (NODE_HEIGHT + V_GAP);
      });
    }

    // --- レベル 1 以降 ---
    sortedLevels.forEach(lv => {
      if (lv === 0) return;
      const kaihenList = levels.get(lv);
      const levelX = PADDING + lv * (NODE_WIDTH + H_GAP);
      const placed = new Set();

      // 親ノードごとの子を配置（配置済みの親の順序に従う）
      this._kaihenNodes.forEach(parentNode => {
        if (parentNode.level !== lv - 1) return;
        const children = kaihenList.filter(
          k => k.requires && k.requires.includes(parentNode.kaihen.id) && !placed.has(k.id)
        );
        children.sort(sortKaihenByOrder);
        if (children.length === 0) return;

        children.forEach((child, idx) => {
          let childY;
          if (idx === 0) {
            childY = parentNode.y;
          } else {
            // 前の兄弟ノードの下
            const prevSibling = nodeMap.get(children[idx - 1].id);
            childY = prevSibling
              ? prevSibling.y + NODE_HEIGHT + V_GAP
              : parentNode.y + idx * (NODE_HEIGHT + V_GAP);
          }
          const node = {
            kaihen: child,
            x: levelX,
            y: Math.max(PADDING, childY),
            width: NODE_WIDTH,
            height: NODE_HEIGHT,
            level: lv,
          };
          this._kaihenNodes.push(node);
          nodeMap.set(child.id, node);
          placed.add(child.id);
        });
      });

      // 複数親を持つ未配置ノード
      kaihenList
        .slice()
        .sort(sortKaihenByOrder)
        .forEach(k => {
        if (placed.has(k.id)) return;
        let totalY = 0, cnt = 0;
        k.requires.forEach(reqId => {
          const p = nodeMap.get(reqId);
          if (p) { totalY += p.y + p.height / 2; cnt++; }
        });
        const targetY = cnt > 0 ? totalY / cnt - NODE_HEIGHT / 2 : PADDING;
        const node = {
          kaihen: k,
          x: levelX,
          y: Math.max(PADDING, targetY),
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          level: lv,
        };
        this._kaihenNodes.push(node);
        nodeMap.set(k.id, node);
      });
    });

    // --- 重なり解消 ---
    this._resolveOverlaps();

    // --- コンテンツサイズ算出 ---
    this._treeContentWidth = 0;
    this._treeContentHeight = 0;
    this._kaihenNodes.forEach(n => {
      this._treeContentWidth  = Math.max(this._treeContentWidth,  n.x + n.width  + PADDING);
      this._treeContentHeight = Math.max(this._treeContentHeight, n.y + n.height + PADDING);
    });
  };

  /**
   * 同レベル内の重なりを押し下げて解消する。
   */
  Window_LifeSimKaihenSelect.prototype._resolveOverlaps = function() {
    const byLevel = new Map();
    this._kaihenNodes.forEach(n => {
      if (!byLevel.has(n.level)) byLevel.set(n.level, []);
      byLevel.get(n.level).push(n);
    });

    byLevel.forEach(nodes => {
      nodes.sort((a, b) => a.y - b.y);
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const minY = prev.y + prev.height + V_GAP;
        if (nodes[i].y < minY) {
          nodes[i].y = minY;
        }
      }
    });
  };

  // ==========================================================
  // Selectable overrides
  // ==========================================================

  Window_LifeSimKaihenSelect.prototype.maxItems = function() {
    return this._kaihenNodes.length;
  };

  Window_LifeSimKaihenSelect.prototype.itemHeight = function() {
    return NODE_HEIGHT;
  };

  Window_LifeSimKaihenSelect.prototype.overallHeight = function() {
    return Math.max(this.innerHeight, this._treeContentHeight);
  };

  Window_LifeSimKaihenSelect.prototype.contentsHeight = function() {
    return this.overallHeight();
  };

  Window_LifeSimKaihenSelect.prototype.contentsWidth = function() {
    return Math.max(this.innerWidth, this._treeContentWidth);
  };

  Window_LifeSimKaihenSelect.prototype.select = function(index) {
    const previousIndex = this._selectedIndex;
    const max = this.maxItems();
    let nextIndex = Number(index);
    if (!Number.isFinite(nextIndex)) nextIndex = -1;
    if (max <= 0) {
      nextIndex = -1;
    } else {
      nextIndex = Math.floor(nextIndex).clamp(-1, max - 1);
    }

    this._selectedIndex = nextIndex;
    if (previousIndex !== this._selectedIndex) {
      this.paint();
    }
    this.refreshCursor();
    this.callUpdateHelp();
    this.ensureCursorVisible(true);
  };

  Window_LifeSimKaihenSelect.prototype.index = function() {
    return this._selectedIndex;
  };

  Window_LifeSimKaihenSelect.prototype.reselect = function() {
    this.select(this._selectedIndex);
    this.cursorVisible = true;
  };

  // デフォルトのカーソル矩形を無効化（カスタム描画するため）
  Window_LifeSimKaihenSelect.prototype.updateCursor = function() {
    this.setCursorRect(0, 0, 0, 0);
  };

  Window_LifeSimKaihenSelect.prototype.itemRect = function(index) {
    const node = this._kaihenNodes[index];
    if (!node) return new Rectangle(0, 0, 0, 0);
    return new Rectangle(
      node.x - this.scrollBaseX(),
      node.y - this.scrollBaseY(),
      node.width,
      node.height
    );
  };

  /**
   * ツリー配置専用のヒットテスト。
   * 標準実装（topIndex/maxVisibleItems 前提）では取りこぼすため、
   * 全ノードを対象に直接判定する。
   */
  Window_LifeSimKaihenSelect.prototype.hitTest = function(x, y) {
    if (!this.innerRect.contains(x, y)) {
      return -1;
    }

    const cx = this.origin.x + x - this.padding;
    const cy = this.origin.y + y - this.padding;

    for (let index = 0; index < this.maxItems(); index++) {
      const rect = this.itemRect(index);
      if (rect.contains(cx, cy)) {
        return index;
      }
    }
    return -1;
  };

  /**
   * タッチ/マウス選択。
   * ツリー用 hitTest と合わせ、選択変更時にカーソルSEを鳴らす。
   */
  Window_LifeSimKaihenSelect.prototype.onTouchSelect = function(trigger) {
    const lastIndex = this.index();
    const hitIndex = this.hitIndex();

    if (hitIndex >= 0) {
      if (hitIndex !== this.index() && this.isCursorMovable()) {
        this.select(hitIndex);
      }

      if (trigger && this.isTouchOkEnabled()) {
        this.processOk();
      }
    }

    if (this.index() !== lastIndex) {
      SoundManager.playCursor();
    }
  };

  /**
   * 左クリックで即決定できるようにする。
   */
  Window_LifeSimKaihenSelect.prototype.onTouchOk = function() {
    if (!this.isOkEnabled()) return;

    const hitIndex = this.hitIndex();
    if (hitIndex < 0) return;

    if (hitIndex !== this.index() && this.isCursorMovable()) {
      this.select(hitIndex);
    }
    this.processOk();
  };

  /**
   * カスタムスクロール — itemRect ベースで可視領域に収める。
   */
  Window_LifeSimKaihenSelect.prototype.ensureCursorVisible = function(smooth) {
    if (this._cursorAll) {
      this.scrollTo(0, 0);
      return;
    }

    if (this.innerHeight <= 0) return;

    const node = this._kaihenNodes[this.index()];
    if (!node) return;

    const margin = 8;
    const itemTop = Math.max(0, node.y - margin);
    const itemBottom = node.y + node.height + margin;
    const maxScrollY = Math.max(0, this.overallHeight() - this.innerHeight);

    let targetY = this.scrollY();
    if (targetY > itemTop) {
      targetY = itemTop;
    } else {
      const minVisibleTop = itemBottom - this.innerHeight;
      if (targetY < minVisibleTop) {
        targetY = minVisibleTop;
      }
    }

    targetY = targetY.clamp(0, maxScrollY);
    if (Math.abs(targetY - this.scrollY()) < 1) return;

    if (smooth) {
      this.smoothScrollTo(this.scrollX(), targetY);
    } else {
      this.scrollTo(this.scrollX(), targetY);
    }
  };

  // ==========================================================
  // Drawing
  // ==========================================================

  Window_LifeSimKaihenSelect.prototype.drawAllItems = function() {
    this.contents.clear();
    const offsetX = this.scrollBaseX();
    const offsetY = this.scrollBaseY();
    this._drawDependencyLines(offsetX, offsetY);
    this._kaihenNodes.forEach((node, idx) => this._drawNode(node, idx, offsetX, offsetY));
  };

  /**
   * 依存関係のエルボー線を描画する。
   */
  Window_LifeSimKaihenSelect.prototype._drawDependencyLines = function(offsetX, offsetY) {
    const lineColor       = "rgba(255,255,255,0.25)";
    const lineColorActive = "rgba(100,220,100,0.6)";

    this._kaihenNodes.forEach(node => {
      const k = node.kaihen;
      if (!k.requires || k.requires.length === 0) return;

      k.requires.forEach(reqId => {
        const parentNode = this._kaihenNodes.find(n => n.kaihen.id === reqId);
        if (!parentNode) return;

        const bothUnlocked =
          KaihenManager.isUnlocked(k.id) && KaihenManager.isUnlocked(reqId);
        const color = bothUnlocked ? lineColorActive : lineColor;

        this._drawElbow(
          parentNode.x + parentNode.width - offsetX,
          parentNode.y + parentNode.height / 2 - offsetY,
          node.x - offsetX,
          node.y + node.height / 2 - offsetY,
          color
        );
      });
    });
  };

  /**
   * エルボー型の接続線（水平→垂直→水平）を描画する。
   */
  Window_LifeSimKaihenSelect.prototype._drawElbow = function(x1, y1, x2, y2, color) {
    const thickness = 2;
    const midX = Math.floor((x1 + x2) / 2);

    // 水平線 1 (x1 → midX)
    const hLen1 = Math.abs(midX - x1);
    this.contents.fillRect(Math.min(x1, midX), y1 - 1, hLen1, thickness, color);

    // 垂直線 (y1 → y2 at midX)
    const vy = Math.min(y1, y2);
    const vh = Math.abs(y2 - y1);
    if (vh > 0) {
      this.contents.fillRect(midX - 1, vy, thickness, vh, color);
    }

    // 水平線 2 (midX → x2)
    const hLen2 = Math.abs(x2 - midX);
    this.contents.fillRect(Math.min(midX, x2), y2 - 1, hLen2, thickness, color);
  };

  /**
   * 1つのノードを描画する。
   */
  Window_LifeSimKaihenSelect.prototype._drawNode = function(node, index, offsetX, offsetY) {
    const k = node.kaihen;
    const isUnlocked      = KaihenManager.isUnlocked(k.id);
    const canUnlock        = KaihenManager.canUnlock(k.id);
    const requirementsMet  = KaihenManager.areRequirementsMet(k.id);
    const isAlphaLocked    = KaihenManager.isAlphaLocked(k.id);
    const isTrialLocked    = KaihenManager.isTrialLocked(k.id);
    const isSelected       = this.index() === index;

    // --- 背景色 ---
    let bgColor;
    if (isUnlocked) {
      bgColor = "rgba(71, 25, 42, 0.85)";
    } else if (canUnlock) {
      bgColor = "rgba(146, 40, 116, 0.85)";
    } else if (requirementsMet) {
      bgColor = "rgba(70,70,90,0.85)";
    } else {
      bgColor = "rgba(40,40,50,0.80)";
    }

    // --- 選択枠 ---
    if (isSelected) {
      this._fillRoundedRect(
        this.contents,
        node.x - offsetX - 3, node.y - offsetY - 3,
        node.width + 6, node.height + 6,
        12,
        "rgba(255,255,255,0.55)"
      );
    }

    // --- 背景 ---
    this._fillRoundedRect(
      this.contents,
      node.x - offsetX,
      node.y - offsetY,
      node.width,
      node.height,
      10,
      bgColor
    );

    // --- テキスト ---
    const pad = 6;
    const textX = node.x - offsetX + pad;
    const textW = node.width - pad * 2;
    const lineH = 20;
    let ty = node.y - offsetY + 4;

    // 名前
    if (isUnlocked) {
      this.changeTextColor(ColorManager.textColor(27)); // 緑
    } else if (!requirementsMet) {
      this.changeTextColor(ColorManager.textColor(7));  // グレー
    } else {
      this.resetTextColor();
    }
    this.contents.fontSize = 16;
    const displayName = isTrialLocked ? "???" : k.name;
    this.drawText(displayName, textX, ty, textW);
    ty += lineH;

    // コスト
    this.resetTextColor();
    this.contents.fontSize = 14;
    const costText = requirementsMet ? `${k.cost} Pt` : "??? Pt";
    this.drawText(costText, textX, ty, textW);
    ty += lineH;

    // ステータス
    this.contents.fontSize = 13;
    if (isUnlocked) {
      this.changeTextColor(ColorManager.textColor(27));
      this.drawText("已获得", textX, ty, textW);
    } else if (isAlphaLocked) {
      this.changeTextColor(ColorManager.textColor(7));
      this.drawText("α版不可获得", textX, ty, textW);
    } else if (isTrialLocked) {
      this.changeTextColor(ColorManager.textColor(7));
      this.drawText("体验版不可获得", textX, ty, textW);
    } else if (KaihenManager.hasReachedDailyLimit()) {
      this.changeTextColor(ColorManager.textColor(18)); // 赤系
      this.drawText("今日已满", textX, ty, textW);
    } else if (!requirementsMet) {
      this.changeTextColor(ColorManager.textColor(7));
      this.drawText("需要前置条件", textX, ty, textW);
    } else if (!canUnlock) {
      this.changeTextColor(ColorManager.textColor(18));
      this.drawText("Pt不足", textX, ty, textW);
    }

    this.resetTextColor();
    this.contents.fontSize = $gameSystem.mainFontSize();
  };

  /**
   * 1px枠線を描画する。
   */
  Window_LifeSimKaihenSelect.prototype._drawBorder = function(x, y, w, h, color) {
    const t = 1;
    this.contents.fillRect(x, y, w, t, color);         // 上
    this.contents.fillRect(x, y + h - t, w, t, color); // 下
    this.contents.fillRect(x, y, t, h, color);         // 左
    this.contents.fillRect(x + w - t, y, t, h, color); // 右
  };

  /**
   * 角丸矩形を描画する。
   */
  Window_LifeSimKaihenSelect.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
    const context = bitmap.context;
    const radius = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));

    context.save();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + w - radius, y);
    context.quadraticCurveTo(x + w, y, x + w, y + radius);
    context.lineTo(x + w, y + h - radius);
    context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    context.lineTo(x + radius, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
    context.fill();
    context.restore();

    bitmap.baseTexture.update();
  };

  // ==========================================================
  // Cursor navigation
  // ==========================================================

  /**
   * 同レベル内で下方向に最も近いノードへ移動。
   */
  Window_LifeSimKaihenSelect.prototype.cursorDown = function(wrap) {
    const cur = this._kaihenNodes[this.index()];
    if (!cur) return;

    let best = null;
    let bestDist = Infinity;
    this._kaihenNodes.forEach((n, i) => {
      if (n.level === cur.level && n.y > cur.y) {
        const dist = n.y - cur.y;
        if (dist < bestDist) { bestDist = dist; best = i; }
      }
    });

    if (best !== null) {
      this.select(best);
    } else if (wrap) {
      let top = null, topY = Infinity;
      this._kaihenNodes.forEach((n, i) => {
        if (n.level === cur.level && n.y < topY) { topY = n.y; top = i; }
      });
      if (top !== null) this.select(top);
    }
  };

  /**
   * 同レベル内で上方向に最も近いノードへ移動。
   */
  Window_LifeSimKaihenSelect.prototype.cursorUp = function(wrap) {
    const cur = this._kaihenNodes[this.index()];
    if (!cur) return;

    let best = null;
    let bestDist = Infinity;
    this._kaihenNodes.forEach((n, i) => {
      if (n.level === cur.level && n.y < cur.y) {
        const dist = cur.y - n.y;
        if (dist < bestDist) { bestDist = dist; best = i; }
      }
    });

    if (best !== null) {
      this.select(best);
    } else if (wrap) {
      let bottom = null, bottomY = -Infinity;
      this._kaihenNodes.forEach((n, i) => {
        if (n.level === cur.level && n.y > bottomY) { bottomY = n.y; bottom = i; }
      });
      if (bottom !== null) this.select(bottom);
    }
  };

  /**
   * 右方向（子ノード方向）へ — Y座標が最も近いノードを優先。
   */
  Window_LifeSimKaihenSelect.prototype.cursorRight = function() {
    const cur = this._kaihenNodes[this.index()];
    if (!cur) return;

    let best = null;
    let bestScore = Infinity;
    const curCenterY = cur.y + cur.height / 2;

    this._kaihenNodes.forEach((n, i) => {
      if (n.x > cur.x) {
        const score = Math.abs(n.y + n.height / 2 - curCenterY)
          + (n.level - cur.level - 1) * 200;
        if (score < bestScore) { bestScore = score; best = i; }
      }
    });
    if (best !== null) this.select(best);
  };

  /**
   * 左方向（親ノード方向）へ。
   */
  Window_LifeSimKaihenSelect.prototype.cursorLeft = function() {
    const cur = this._kaihenNodes[this.index()];
    if (!cur) return;

    let best = null;
    let bestScore = Infinity;
    const curCenterY = cur.y + cur.height / 2;

    this._kaihenNodes.forEach((n, i) => {
      if (n.x < cur.x) {
        const score = Math.abs(n.y + n.height / 2 - curCenterY)
          + (cur.level - n.level - 1) * 200;
        if (score < bestScore) { bestScore = score; best = i; }
      }
    });
    if (best !== null) this.select(best);
  };

  // ==========================================================
  // Public API
  // ==========================================================

  Window_LifeSimKaihenSelect.prototype.currentKaihenId = function() {
    const node = this._kaihenNodes[this.index()];
    return node ? node.kaihen.id : null;
  };

  Window_LifeSimKaihenSelect.prototype.currentKaihen = function() {
    const node = this._kaihenNodes[this.index()];
    return node ? node.kaihen : null;
  };

  Window_LifeSimKaihenSelect.prototype.refresh = function() {
    this.buildKaihenTree();

    if (this.maxItems() <= 0) {
      this._selectedIndex = -1;
    } else if (this._selectedIndex < 0) {
      this._selectedIndex = 0;
    } else if (this._selectedIndex >= this.maxItems()) {
      this._selectedIndex = this.maxItems() - 1;
    }

    this.createContents();
    Window_Selectable.prototype.refresh.call(this);
    this.ensureCursorVisible(false);
  };

  // ==========================================================
  // Register
  // ==========================================================
  window.Window_LifeSimKaihenSelect = Window_LifeSimKaihenSelect;

})();
