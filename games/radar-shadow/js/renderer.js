/* ============================================================================
 * 雷达暗影：1980→2026  |  js/renderer.js
 * Dual-Device (PC + Mobile WebView) Satellite Bathymetry & 3D Hillshaded Hex
 * Renderer + 3-Step Onboarding Overlays + Auto-Shadow Route Visualizer +
 * Live ELINT RF Spectrum Oscilloscope (Legacy WebView Safe, Vector Only)
 * ============================================================================ */
(function (root) {
  'use strict';

  var HexGrid = root.HexGrid;
  var ScenariosData = root.ScenariosData;
  var consoleFont = ' "Radar Console", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

  function safeRoundRect(ctx, x, y, w, h, r) {
    if (typeof root.drawRoundRect === 'function') {
      root.drawRoundRect(ctx, x, y, w, h, r);
      return;
    }
    var rad = Math.max(0, Math.min(r || 0, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function hash2D(ix, iy, seed) {
    var n = (ix * 374761393 + iy * 668265263 + (seed || 1337) * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoise2D(x, y, seed) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx);
    var uy = fy * fy * (3 - 2 * fy);
    var a = hash2D(ix, iy, seed);
    var b = hash2D(ix + 1, iy, seed);
    var c = hash2D(ix, iy + 1, seed);
    var d = hash2D(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm2D(x, y, seed) {
    var v = 0;
    var amp = 0.55;
    var freq = 1.0;
    for (var i = 0; i < 3; i++) {
      v += amp * valueNoise2D(x * freq, y * freq, seed + i * 71);
      freq *= 2.05;
      amp *= 0.48;
    }
    return v;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  class HexRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 960;
      this.height = 600;
      this.hexSize = 26.5;
      this.originX = 60;
      this.originY = 58;
      this.isCompact = false;

      this.playerShadowPattern = null;
      this.enemyShadowPattern = null;
      this.fogDotPattern = null;

      this._terrainCanvas = null;
      this._terrainCacheKey = '';
      this._enemyNetCacheKey = '';
      this._enemyNetCache = null;
      this._replayCacheKey = '';
      this._replayPlayerField = null;
      this._replayEnemyField = null;
      this._mapTextWrapCache = new Map();
      this.goalRightInset = 10;
      if (document.fonts) {
        document.fonts.ready.then(() => this._mapTextWrapCache.clear());
      }

      this._buildPatterns();
      this.resize();
    }

    _buildPatterns() {
      this.playerShadowPattern = this._makeHatchPattern('rgba(7, 13, 18, 0.74)', 'rgba(130, 158, 178, 0.34)', 8, -45);
      this.enemyShadowPattern = this._makeHatchPattern('rgba(4, 26, 20, 0.64)', 'rgba(53, 224, 161, 0.48)', 8, 45);

      var fc = document.createElement('canvas');
      fc.width = 16;
      fc.height = 16;
      var fctx = fc.getContext('2d');
      fctx.fillStyle = 'rgba(7, 16, 16, 0.45)';
      fctx.fillRect(0, 0, 16, 16);
      fctx.strokeStyle = 'rgba(110, 179, 163, 0.075)';
      fctx.lineWidth = 1;
      fctx.beginPath();
      fctx.moveTo(6, 8); fctx.lineTo(10, 8);
      fctx.moveTo(8, 6); fctx.lineTo(8, 10);
      fctx.stroke();
      this.fogDotPattern = this.ctx.createPattern(fc, 'repeat');
    }

    _makeHatchPattern(bg, stroke, step, deg) {
      var p = document.createElement('canvas');
      p.width = step * 2;
      p.height = step * 2;
      var g = p.getContext('2d');
      g.fillStyle = bg;
      g.fillRect(0, 0, p.width, p.height);
      g.strokeStyle = stroke;
      g.lineWidth = 1.5;
      g.beginPath();
      if (deg < 0) {
        g.moveTo(0, step); g.lineTo(step, 0);
        g.moveTo(0, step * 2); g.lineTo(step * 2, 0);
        g.moveTo(step, step * 2); g.lineTo(step * 2, step);
      } else {
        g.moveTo(0, step); g.lineTo(step, step * 2);
        g.moveTo(0, 0); g.lineTo(step * 2, step * 2);
        g.moveTo(step, 0); g.lineTo(step * 2, step);
      }
      g.stroke();
      return this.ctx.createPattern(p, 'repeat');
    }

    resize() {
      var parent = this.canvas.parentElement;
      if (!parent) return;
      var cssW = parent.clientWidth;
      var cssH = parent.clientHeight;
      if (cssW < 1 || cssH < 1) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = cssW;
      this.height = cssH;
      this.isCompact = cssW < 540;

      this.canvas.width = Math.floor(cssW * this.dpr);
      this.canvas.height = Math.floor(cssH * this.dpr);
      var cols = ScenariosData.COLS;
      var rows = ScenariosData.ROWS;
      // Minimize side padding on mobile phones so hexes are as big & easy to tap as possible!
      var reference = parent.closest('.reference-ready');
      var wide = reference && reference.classList.contains('reference-landscape');
      var padX = wide ? cssW * 0.10 : (this.isCompact ? 8 : 26);
      var pause = reference && !wide && reference.querySelector('#btn-pause');
      this.goalRightInset = pause ? Math.max(10, parent.offsetLeft + cssW - pause.offsetLeft + 8) : 10;
      var captionSpace = Math.min(this.isCompact ? 49 : 36, cssH * 0.24);
      var padTop = Math.max(captionSpace, reference ? cssH * 0.105 : 0);
      var padBottom = padTop;
      var availW = Math.max(1, cssW - padX * 2);
      var availH = Math.max(1, cssH - padTop - padBottom);

      var gridWUnits = 1.5 * (cols - 1) + 2;
      var gridHUnits = HexGrid.SQRT3 * (rows + 0.5);
      this.hexSize = Math.max(0.1, Math.floor(Math.min(availW / gridWUnits, availH / gridHUnits) * 10) / 10);

      var totalW = gridWUnits * this.hexSize;
      var totalH = gridHUnits * this.hexSize;
      this.originX = (cssW - totalW) * 0.5 + this.hexSize;
      this.originY = padTop + (availH - totalH) * 0.5 + (HexGrid.SQRT3 * 0.5 * this.hexSize);

      this._terrainCacheKey = '';
    }

    hexCenter(col, row) {
      return HexGrid.hexToPixel(col, row, this.hexSize, this.originX, this.originY);
    }

    floatHexToPixel(xHex, yHex) {
      var c0 = Math.floor(xHex);
      var c1 = Math.ceil(xHex);
      var fracC = xHex - c0;
      var p0 = HexGrid.hexToPixel(c0, yHex, this.hexSize, this.originX, this.originY);
      if (c0 === c1) return p0;
      var p1 = HexGrid.hexToPixel(c1, yHex, this.hexSize, this.originX, this.originY);
      return {
        x: p0.x + (p1.x - p0.x) * fracC,
        y: p0.y + (p1.y - p0.y) * fracC
      };
    }

    pixelToHex(cssX, cssY) {
      var h = HexGrid.pixelToHex(cssX, cssY, this.hexSize, this.originX, this.originY);
      if (h.col < 0 || h.col >= ScenariosData.COLS || h.row < 0 || h.row >= ScenariosData.ROWS) {
        return null;
      }
      return h;
    }

    _traceHex(ctx, cx, cy, r) {
      var pts = HexGrid.hexCorners(cx, cy, r);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < 6; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    }

    // =========================================================================
    // SATELLITE BATHYMETRY & 3D HILLSHADED ELEVATION RELIEF CACHE
    // =========================================================================
    _ensureTerrainCache(engine) {
      var key = engine.scenarioId + '_' + engine.seed + '_' + this.width + 'x' + this.height + '_' + this.hexSize;
      if (this._terrainCanvas && this._terrainCacheKey === key) return;
      this._terrainCacheKey = key;

      if (!this._terrainCanvas) {
        this._terrainCanvas = document.createElement('canvas');
      }
      var tc = this._terrainCanvas;
      tc.width = Math.floor(this.width * this.dpr);
      tc.height = Math.floor(this.height * this.dpr);
      var tctx = tc.getContext('2d');
      tctx.save();
      tctx.scale(this.dpr, this.dpr);

      var step = 3;
      var gw = Math.ceil(this.width / step) + 2;
      var gh = Math.ceil(this.height / step) + 2;
      var hField = new Float32Array(gw * gh);

      var hexPts = [];
      for (var r = 0; r < engine.rows; r++) {
        for (var c = 0; c < engine.cols; c++) {
          var p = this.hexCenter(c, r);
          var e = engine.getElev(c, r);
          hexPts.push({ x: p.x, y: p.y, elev: e, col: c, row: r });
        }
      }

      var seedNum = engine.scenarioId === 'era2026' ? 2026 : (engine.scenarioId === 'era2008' ? 2008 : (engine.scenarioId === 'eraTutorial' ? 100 : 1980));
      var invScale = 1 / Math.max(14, this.hexSize * 1.18);
      var influenceRad2 = Math.pow(this.hexSize * 2.55, 2);

      for (var gy = 0; gy < gh; gy++) {
        var py = gy * step;
        for (var gx = 0; gx < gw; gx++) {
          var px = gx * step;
          var approx = HexGrid.pixelToHex(px, py, this.hexSize, this.originX, this.originY);
          var cMin = Math.max(0, approx.col - 2);
          var cMax = Math.min(engine.cols - 1, approx.col + 2);
          var rMin = Math.max(0, approx.row - 2);
          var rMax = Math.min(engine.rows - 1, approx.row + 2);

          var wSum = 0;
          var eSum = 0;
          var minLandD2 = 1e9;

          for (var rr = rMin; rr <= rMax; rr++) {
            for (var cc = cMin; cc <= cMax; cc++) {
              var hp = hexPts[rr * engine.cols + cc];
              var dx = px - hp.x;
              var dy = py - hp.y;
              var d2 = dx * dx + dy * dy;
              if (hp.elev >= 1 && d2 < minLandD2) minLandD2 = d2;
              if (d2 > influenceRad2) continue;
              var w = Math.exp(-d2 / (this.hexSize * this.hexSize * 0.62));
              wSum += w;
              eSum += w * (hp.elev === 0 ? -0.45 : (hp.elev === 1 ? 0.78 : (hp.elev === 2 ? 1.65 : 3.05)));
            }
          }

          var val = wSum > 0.0001 ? (eSum / wSum) : -0.65;
          if (val < 0.25) {
            var distFromLand = Math.sqrt(minLandD2) / (this.hexSize * 3.0);
            val -= clamp(distFromLand * 0.42, 0, 0.75);
          }

          var n = fbm2D(px * invScale * 1.45, py * invScale * 1.45, seedNum) - 0.5;
          val += n * (val > 0.35 ? 0.52 : 0.22);
          hField[gy * gw + gx] = val;
        }
      }

      var imgCanvas = document.createElement('canvas');
      imgCanvas.width = gw - 1;
      imgCanvas.height = gh - 1;
      var ictx = imgCanvas.getContext('2d');
      var imgData = ictx.createImageData(imgCanvas.width, imgCanvas.height);
      var data = imgData.data;

      var lx = -0.68;
      var ly = -0.64;
      var lz = 0.36;

      for (var y = 0; y < gh - 1; y++) {
        for (var x = 0; x < gw - 1; x++) {
          var idx = y * gw + x;
          var h = hField[idx];
          var hx = hField[idx + 1];
          var hy = hField[idx + gw];
          var off = (y * (gw - 1) + x) * 4;

          var R, G, B;
          if (h < 0.24) {
            // Deep Bunker Emerald-Teal Bathymetry (harmonizes with green phosphor radar aesthetic!)
            var depthT = clamp((h + 1.05) / 1.29, 0, 1);
            R = 3 + depthT * 8;
            G = 27 + depthT * 20;
            B = 27 + depthT * 20;

            if (h > 0.14) {
              var shelf = (h - 0.14) / 0.10;
              R += shelf * 14;
              G += shelf * 36;
              B += shelf * 30;
            }

          } else {
            var dhdx = (hx - h) * 3.1;
            var dhdy = (hy - h) * 3.1;
            var invLen = 1 / Math.sqrt(dhdx * dhdx + dhdy * dhdy + 1);
            var nx = -dhdx * invLen;
            var ny = -dhdy * invLen;
            var nz = invLen;
            var shade = clamp(0.74 + (nx * lx + ny * ly + nz * lz) * 0.68, 0.54, 1.38);

            if (h < 1.1) {
              var t1 = clamp((h - 0.24) / 0.86, 0, 1);
              R = (22 + t1 * 17) * shade;
              G = (39 + t1 * 14) * shade;
              B = (25 + t1 * 11) * shade;
            } else if (h < 2.0) {
              var t2 = clamp((h - 1.1) / 0.9, 0, 1);
              R = (37 + t2 * 18) * shade;
              G = (51 + t2 * 15) * shade;
              B = (45 + t2 * 16) * shade;
            } else {
              var t3 = clamp((h - 2.0) / 1.25, 0, 1);
              R = (56 + t3 * 36) * shade;
              G = (66 + t3 * 36) * shade;
              B = (65 + t3 * 36) * shade;
            }

          }

          var grain = (hash2D(x, y, seedNum + 19) - 0.5) * 5;
          data[off] = clamp(Math.round(R + grain), 0, 255);
          data[off + 1] = clamp(Math.round(G + grain), 0, 255);
          data[off + 2] = clamp(Math.round(B + grain), 0, 255);
          data[off + 3] = 255;
        }
      }
      ictx.putImageData(imgData, 0, 0);

      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(imgCanvas, 0, 0, this.width, this.height);
      this._drawTerrainContours(tctx, hField, gw, gh, step);

      // Subtle emerald-bunker radar phosphor ambient glow + vignette
      var vig = tctx.createRadialGradient(
        this.width * 0.5, this.height * 0.5, Math.min(this.width, this.height) * 0.34,
        this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.74
      );
      vig.addColorStop(0, 'rgba(35, 210, 145, 0.04)');
      vig.addColorStop(1, 'rgba(3, 11, 10, 0.34)');
      tctx.fillStyle = vig;
      tctx.fillRect(0, 0, this.width, this.height);

      // Tactical hex grid & topographic elevation survey symbols
      var hexR = this.hexSize - 0.45;
      for (var row = 0; row < engine.rows; row++) {
        for (var col = 0; col < engine.cols; col++) {
          var elev = engine.getElev(col, row);
          var pt = this.hexCenter(col, row);
          this._traceHex(tctx, pt.x, pt.y, hexR);
          tctx.strokeStyle = elev === 0
            ? 'rgba(101, 196, 197, 0.31)'
            : (elev === 3 ? 'rgba(209, 221, 206, 0.40)' : 'rgba(151, 197, 180, 0.32)');
          tctx.lineWidth = elev === 3 ? 1.1 : 0.85;
          tctx.stroke();

          if (elev === 2) {
            this._drawHighlandSurvey(tctx, pt.x, pt.y, hexR);
          } else if (elev === 3) {
            this._drawMountainRidgeSurvey(tctx, pt.x, pt.y, hexR);
          }
        }
      }

      tctx.restore();
    }

    _drawTerrainContours(ctx, field, columns, rows, step) {
      var levels = [-0.10, 0.24, 0.43, 0.62, 0.81, 1, 1.2, 1.42, 1.64, 1.88, 2.12, 2.38, 2.65, 2.91];
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (var n = 0; n < levels.length; n++) {
        var level = levels[n];
        ctx.beginPath();
        for (var y = 0; y < rows - 1; y++) {
          for (var x = 0; x < columns - 1; x++) {
            var index = y * columns + x;
            var a = field[index], b = field[index + 1];
            var c = field[index + columns + 1], d = field[index + columns];
            if (level <= Math.min(a, b, c, d) || level > Math.max(a, b, c, d)) continue;
            var ends = [];
            if ((a < level) !== (b < level)) ends.push([x + (level - a) / (b - a), y]);
            if ((b < level) !== (c < level)) ends.push([x + 1, y + (level - b) / (c - b)]);
            if ((d < level) !== (c < level)) ends.push([x + (level - d) / (c - d), y + 1]);
            if ((a < level) !== (d < level)) ends.push([x, y + (level - a) / (d - a)]);
            for (var i = 1; i < ends.length; i += 2) {
              ctx.moveTo(ends[i - 1][0] * step, ends[i - 1][1] * step);
              ctx.lineTo(ends[i][0] * step, ends[i][1] * step);
            }
          }
        }
        ctx.lineWidth = n === 1 ? 1.0 : 0.55;
        ctx.strokeStyle = n === 1 ? 'rgba(200, 192, 137, 0.57)' :
          (level < 0 ? 'rgba(97, 177, 157, 0.25)' : 'rgba(190, 203, 160, 0.39)');
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHighlandSurvey(ctx, cx, cy, r) {
      ctx.save();
      this._traceHex(ctx, cx, cy, r * 0.62);
      ctx.strokeStyle = 'rgba(182, 208, 184, 0.24)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawMountainRidgeSurvey(ctx, cx, cy, r) {
      ctx.save();
      this._traceHex(ctx, cx, cy, r * 0.76);
      ctx.strokeStyle = 'rgba(202, 218, 228, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.46);
      ctx.lineTo(cx + r * 0.40, cy + r * 0.24);
      ctx.lineTo(cx, cy + r * 0.08);
      ctx.closePath();
      ctx.fillStyle = 'rgba(14, 22, 26, 0.72)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.46);
      ctx.lineTo(cx, cy + r * 0.08);
      ctx.lineTo(cx - r * 0.40, cy + r * 0.24);
      ctx.closePath();
      ctx.fillStyle = 'rgba(188, 208, 218, 0.56)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.46, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#e6f2f8';
      ctx.fill();

      ctx.restore();
    }

    _buildReplayRadars(baseRadars, snapRadars) {
      var out = [];
      for (var i = 0; i < baseRadars.length; i++) {
        var base = baseRadars[i];
        var snap = snapRadars && snapRadars[i] ? snapRadars[i] : base;
        out.push({
          id: base.id,
          code: base.code,
          faction: base.faction,
          col: snap.col,
          row: snap.row,
          alive: snap.alive,
          active: snap.active,
          range: base.range,
          trackChannels: base.trackChannels,
          meterWave: base.meterWave,
          sweepAngle: base.sweepAngle,
          lockedUnitIds: [],
          saturatedTimer: 0,
          elintExposure: 0
        });
      }
      return out;
    }

    render(engine, uiState, chartUnderlay) {
      var ctx = this.ctx;
      var state = uiState || {};
      var replayFrame = (engine.fogRevealed && typeof state.replayFrameIndex === 'number' && engine.replayFrames[state.replayFrameIndex])
        ? engine.replayFrames[state.replayFrameIndex]
        : null;
      var isReplay = !!replayFrame;
      var showingRoute = (state.waypoints && state.waypoints.length > 0) || typeof state.satPreviewCol === 'number';

      if (!chartUnderlay) this._ensureTerrainCache(engine);

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);

      if (engine.screenShake > 0.01 && !isReplay) {
        var mag = engine.screenShake * 5;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      if (chartUnderlay) {
        this._drawEraChartTint(ctx, engine.scenarioId);
        this._drawChartGrid(ctx, engine);
      } else {
        ctx.drawImage(this._terrainCanvas, 0, 0, this.width, this.height);
        this._drawAxisLabels(ctx);
      }

      var activePlayerRadars;
      var activePlayerField;
      var visibleEnemyRadars;
      var shownEnemyNet;

      if (isReplay) {
        var pSnaps = this._buildReplayRadars(engine.player.radars, replayFrame.playerRadars);
        var eSnaps = this._buildReplayRadars(engine.enemy.radars, replayFrame.enemyRadars);
        activePlayerRadars = pSnaps.filter(function (r) { return r.alive && r.active; });
        visibleEnemyRadars = eSnaps.filter(function (r) { return r.alive && r.active; });
        var repKey = engine.scenarioId + '|' + engine.seed + '|' + state.replayFrameIndex;
        if (repKey !== this._replayCacheKey) {
          this._replayCacheKey = repKey;
          this._replayPlayerField = HexGrid.computeFactionRadarNetwork(
            engine.gridApi, activePlayerRadars, engine.scenario.playerConfig.multiStatic
          );
          this._replayEnemyField = visibleEnemyRadars.length > 0
            ? HexGrid.computeFactionRadarNetwork(engine.gridApi, visibleEnemyRadars, engine.scenario.enemyConfig.multiStatic)
            : null;
        }
        activePlayerField = this._replayPlayerField;
        shownEnemyNet = this._replayEnemyField;
      } else {
        activePlayerRadars = engine.player.radars.filter(function (r) { return r.alive && r.active; });
        activePlayerField = engine.player.radarField;
        visibleEnemyRadars = engine.enemy.radars.filter(function (r) {
          return r.alive && r.active && (engine.fogRevealed || r.revealedToEnemy);
        });
        if (visibleEnemyRadars.length > 0) {
          var eKey = engine.scenarioId + '|' + engine.seed + '|' +
            visibleEnemyRadars.map(function (r) { return r.id + ':' + r.col + ',' + r.row; }).join(';');
          if (eKey !== this._enemyNetCacheKey) {
            this._enemyNetCacheKey = eKey;
            this._enemyNetCache = HexGrid.computeFactionRadarNetwork(
              engine.gridApi, visibleEnemyRadars, engine.scenario.enemyConfig.multiStatic
            );
          }
          shownEnemyNet = this._enemyNetCache;
        } else {
          shownEnemyNet = null;
        }
      }

      this._drawRadarFieldsAndShadows(ctx, engine, activePlayerField, shownEnemyNet, activePlayerRadars, visibleEnemyRadars);
      this._drawMultiStaticLinks(ctx, engine, activePlayerField, activePlayerRadars, visibleEnemyRadars);

      if (!engine.fogRevealed) {
        this._drawFogOfWar(ctx, engine);
      }

      if (state.hoverHex) {
        var hp = this.hexCenter(state.hoverHex.col, state.hoverHex.row);
        this._traceHex(ctx, hp.x, hp.y, this.hexSize - 0.8);
        ctx.strokeStyle = 'rgba(232, 246, 250, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (engine.fogRevealed) {
        this._drawRecordedTrails(ctx, engine, isReplay ? replayFrame.time : engine.time);
      }

      if (!isReplay) {
        this._drawElintPings(ctx, engine);
      }

      this._drawRadarSweeps(ctx, activePlayerRadars, visibleEnemyRadars);
      this._drawStructures(ctx, engine, replayFrame, isReplay);
      this._drawSatellites(ctx, engine, replayFrame);
      this._drawUnits(ctx, engine, replayFrame, showingRoute);

      if (!isReplay) {
        this._drawMissiles(ctx, engine);
      }

      if (engine.status === 'playing') {
        this._drawInteractiveOverlay(ctx, engine, state, shownEnemyNet);
        if (state.aiHintEnabled && !engine.isTutorial && !showingRoute && state.currentAdvice) {
          this._drawAiHintBeacon(ctx, engine, state.currentAdvice);
        }
      }

      if (engine.isTutorial && engine.tutorial && engine.status === 'playing') {
        this._drawTutorialOverlay(ctx, engine, state);
      }

      if (!isReplay) {
        this._drawEffects(ctx, engine, showingRoute);
        if (engine.interlockBannerTimer > 0) {
          this._drawInterlockBrokenBanner(ctx, engine.interlockBannerTimer);
        }
      }

      if (engine.fogRevealed) {
        this._drawTruthRevealWatermark(ctx, engine, replayFrame);
      } else if (engine.status === 'playing' && (state.paused || state.slowMoActive)) {
        this._drawTimeScaleFrame(ctx, !!state.paused);
      }

      ctx.restore();

      if (engine.status === 'playing' && !isReplay) {
        ctx.save();
        ctx.scale(this.dpr, this.dpr);
        this._drawChartGuidanceHUD(ctx, engine, state, showingRoute);
        ctx.restore();
      }
    }

    _drawEraChartTint(ctx, scenarioId) {
      if (scenarioId === 'era2008') {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 42, 64, 0.22)';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      } else if (scenarioId === 'era2026') {
        ctx.save();
        ctx.fillStyle = 'rgba(24, 14, 54, 0.28)';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }

    _drawChartGrid(ctx, engine) {
      var radius = this.hexSize - 0.35;
      var is2026 = engine.scenarioId === 'era2026';
      var is2008 = engine.scenarioId === 'era2008';
      ctx.lineWidth = 0.8;
      for (var row = 0; row < engine.rows; row++) {
        for (var col = 0; col < engine.cols; col++) {
          var elevation = engine.getElev(col, row);
          var point = this.hexCenter(col, row);
          this._traceHex(ctx, point.x, point.y, radius);
          if (elevation === 0) {
            ctx.strokeStyle = is2026 ? 'rgba(136, 152, 232, 0.34)' : (is2008 ? 'rgba(98, 198, 228, 0.36)' : 'rgba(99, 186, 193, 0.36)');
          } else {
            ctx.strokeStyle = is2026 ? 'rgba(176, 178, 236, 0.36)' : 'rgba(160, 195, 170, 0.36)';
          }
          ctx.stroke();
          if (elevation === 3) this._drawMountainRidgeSurvey(ctx, point.x, point.y, radius);
        }
      }
    }

    _drawTimeScaleFrame(ctx, isPaused) {
      ctx.save();
      var color = isPaused ? 'rgba(245, 179, 53, 0.72)' : 'rgba(53, 224, 161, 0.24)';
      var pad = 6;
      var len = this.isCompact ? 16 : 24;
      ctx.strokeStyle = color;
      ctx.lineWidth = isPaused ? 2.6 : 2.0;
      ctx.beginPath();
      // TL
      ctx.moveTo(pad, pad + len); ctx.lineTo(pad, pad); ctx.lineTo(pad + len, pad);
      // TR
      ctx.moveTo(this.width - pad - len, pad); ctx.lineTo(this.width - pad, pad); ctx.lineTo(this.width - pad, pad + len);
      // BR
      ctx.moveTo(this.width - pad, this.height - pad - len); ctx.lineTo(this.width - pad, this.height - pad); ctx.lineTo(this.width - pad - len, this.height - pad);
      // BL
      ctx.moveTo(pad + len, this.height - pad); ctx.lineTo(pad, this.height - pad); ctx.lineTo(pad, this.height - pad - len);
      ctx.stroke();

      if (isPaused) {
        ctx.fillStyle = 'rgba(8, 18, 24, 0.14)';
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.restore();
    }

    _drawAxisLabels(ctx) {
      ctx.save();
      ctx.font = '700 ' + (this.isCompact ? '10px' : '11px') + ' Consolas, "Microsoft YaHei", monospace';
      ctx.fillStyle = 'rgba(175, 199, 180, 0.39)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var letters = 'ABCDEFGHIJKLMNOP';
      var topLabelY = Math.max(10, this.originY - this.hexSize * 1.12);
      var colStep = this.isCompact ? 2 : 1;
      for (var c = 0; c < ScenariosData.COLS; c += colStep) {
        var pt = this.hexCenter(c, 0);
        ctx.fillText(letters[c], pt.x, topLabelY);
      }

      if (!this.isCompact) {
        ctx.textAlign = 'right';
        for (var r = 0; r < ScenariosData.ROWS; r++) {
          var rpt = this.hexCenter(0, r);
          ctx.fillText(String(r + 1), this.originX - this.hexSize * 1.24, rpt.y);
        }
      }

      ctx.restore();
    }

    _drawRadarFieldsAndShadows(ctx, engine, pField, shownEnemyNet, activePlayerRadars, visibleEnemyRadars) {
      var r = this.hexSize - 0.8;
      var is2026Player = !!engine.scenario.playerConfig.meterWave;
      var is2026Enemy = !!engine.scenario.enemyConfig.meterWave;
      var self = this;

      if (pField && pField.inRange.size > 0) {
        pField.visible.forEach(function (k) {
          var pos = HexGrid.parseKey(k);
          var pt = self.hexCenter(pos.col, pos.row);
          var overlap = (pField.coverCount.get(k) || 1) >= 2;
          self._traceHex(ctx, pt.x, pt.y, r);
          if (is2026Player && pField.multiStaticActive) {
            ctx.fillStyle = overlap ? 'rgba(169, 133, 255, 0.22)' : 'rgba(91, 198, 255, 0.14)';
          } else {
            ctx.fillStyle = overlap ? 'rgba(91, 198, 255, 0.13)' : 'rgba(91, 198, 255, 0.07)';
          }
          ctx.fill();
          ctx.strokeStyle = is2026Player ? 'rgba(169, 133, 255, 0.30)' : 'rgba(91, 198, 255, 0.26)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        });

        pField.shadowed.forEach(function (k) {
          var pos = HexGrid.parseKey(k);
          var pt = self.hexCenter(pos.col, pos.row);
          self._traceHex(ctx, pt.x, pt.y, r);
          ctx.fillStyle = self.playerShadowPattern || 'rgba(10, 14, 19, 0.74)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(138, 166, 184, 0.44)';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        });
      }

      if (shownEnemyNet && shownEnemyNet.inRange.size > 0) {
        shownEnemyNet.visible.forEach(function (k) {
          var pos = HexGrid.parseKey(k);
          var pt = self.hexCenter(pos.col, pos.row);
          self._traceHex(ctx, pt.x, pt.y, r);
          ctx.fillStyle = (is2026Enemy && shownEnemyNet.multiStaticActive)
            ? 'rgba(196, 102, 232, 0.17)'
            : 'rgba(239, 69, 80, 0.15)';
          ctx.fill();
          ctx.strokeStyle = is2026Enemy ? 'rgba(218, 122, 244, 0.36)' : 'rgba(239, 69, 80, 0.34)';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        });

        shownEnemyNet.shadowed.forEach(function (k) {
          var pos = HexGrid.parseKey(k);
          var pt = self.hexCenter(pos.col, pos.row);
          self._traceHex(ctx, pt.x, pt.y, r);
          ctx.fillStyle = self.enemyShadowPattern || 'rgba(4, 24, 18, 0.65)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(53, 224, 161, 0.65)';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        });
      }

      this._drawShadowEdgeRays(ctx, engine, activePlayerRadars, 'rgba(148, 178, 196, 0.24)');
      this._drawShadowEdgeRays(ctx, engine, visibleEnemyRadars, 'rgba(53, 224, 161, 0.34)');
    }

    _drawShadowEdgeRays(ctx, engine, radars, strokeColor) {
      if (!radars || radars.length === 0) return;
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      for (var i = 0; i < radars.length; i++) {
        var rad = radars[i];
        var rp = this.hexCenter(rad.col, rad.row);
        var maxPixR = rad.range * this.hexSize * 1.44;

        for (var row = 0; row < engine.rows; row++) {
          for (var col = 0; col < engine.cols; col++) {
            if (engine.getElev(col, row) < 3) continue;
            var dHex = HexGrid.hexDistance(rad, { col: col, row: row });
            if (dHex < 1 || dHex > rad.range - 0.8) continue;

            var mp = this.hexCenter(col, row);
            var dx = mp.x - rp.x;
            var dy = mp.y - rp.y;
            var dist = Math.hypot(dx, dy);
            if (dist < 1 || dist >= maxPixR) continue;

            var baseAngle = Math.atan2(dy, dx);
            var halfSpread = Math.asin(clamp((this.hexSize * 0.68) / dist, 0.05, 0.55));
            var angles = [baseAngle - halfSpread, baseAngle + halfSpread];
            for (var a = 0; a < 2; a++) {
              var sx = rp.x + Math.cos(angles[a]) * (dist + this.hexSize * 0.25);
              var sy = rp.y + Math.sin(angles[a]) * (dist + this.hexSize * 0.25);
              var ex = rp.x + Math.cos(angles[a]) * maxPixR;
              var ey = rp.y + Math.sin(angles[a]) * maxPixR;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(ex, ey);
              ctx.stroke();
            }
          }
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawMultiStaticLinks(ctx, engine, pField, activePlayerRadars, visibleEnemyRadars) {
      var pulse = (engine.time * 1.4) % 1;
      if (pField && pField.multiStaticActive && activePlayerRadars.length >= 2) {
        this._drawLinkChain(ctx, activePlayerRadars, '#a985ff', '#5bc6ff', pulse, '多基地联锁');
      }
      if (engine.scenario.enemyConfig.multiStatic && visibleEnemyRadars.length >= 2) {
        this._drawLinkChain(ctx, visibleEnemyRadars, '#ef4550', '#d09cff', (pulse + 0.5) % 1, '敌天网联锁');
      }
    }

    _drawLinkChain(ctx, radars, colorA, colorB, pulse, label) {
      if (radars.length < 2) return;
      ctx.save();
      for (var i = 0; i < radars.length; i++) {
        for (var j = i + 1; j < radars.length; j++) {
          var a = this.hexCenter(radars[i].col, radars[i].row);
          var b = this.hexCenter(radars[j].col, radars[j].row);

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = colorA;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          var px = a.x + (b.x - a.x) * pulse;
          var py = a.y + (b.y - a.y) * pulse;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = colorB;
          ctx.globalAlpha = 0.95;
          ctx.fill();
        }
      }
      var m0 = this.hexCenter(radars[0].col, radars[0].row);
      var m1 = this.hexCenter(radars[1].col, radars[1].row);
      this._drawFloatingTag(ctx, (m0.x + m1.x) * 0.5, (m0.y + m1.y) * 0.5, label, colorB);
      ctx.restore();
    }

    _drawFogOfWar(ctx, engine) {
      var r = this.hexSize - 0.35;
      for (var row = 0; row < engine.rows; row++) {
        for (var col = 0; col < engine.cols; col++) {
          var k = HexGrid.keyOf(col, row);
          var cell = engine.player.fog[k];
          var state = cell ? cell.state : 'unknown';
          if (state === 'visible') continue;

          var pt = this.hexCenter(col, row);
          this._traceHex(ctx, pt.x, pt.y, r);
          if (state === 'unknown') {
            ctx.fillStyle = this.fogDotPattern || 'rgba(6, 12, 16, 0.72)';
            ctx.fill();
            if (engine.getElev(col, row) === 3) {
              ctx.strokeStyle = 'rgba(164, 188, 204, 0.28)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = 'rgba(6, 12, 16, 0.25)';
            ctx.fill();
          }
        }
      }
    }

    _drawRecordedTrails(ctx, engine, upToTime) {
      ctx.save();
      for (var i = 0; i < engine.recordedTrails.length; i++) {
        var rec = engine.recordedTrails[i];
        var pts = rec.points;
        if (!pts || pts.length < 2) continue;

        ctx.beginPath();
        var drawn = 0;
        for (var j = 0; j < pts.length; j++) {
          if (pts[j].t > upToTime + 0.05) break;
          var p = this.hexCenter(pts[j].col, pts[j].row);
          if (drawn === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
          drawn++;
        }
        if (drawn < 2) continue;

        if (rec.faction === 'player') {
          ctx.strokeStyle = rec.cardId === 'stealth'
            ? 'rgba(245, 179, 53, 0.85)'
            : (rec.cardId === 'decoy' ? 'rgba(169, 133, 255, 0.65)' : 'rgba(91, 198, 255, 0.70)');
        } else {
          ctx.strokeStyle = rec.cardId === 'stealth' ? 'rgba(239, 69, 80, 0.85)' : 'rgba(245, 179, 53, 0.55)';
        }
        ctx.lineWidth = rec.cardId === 'stealth' ? 2.4 : 1.6;
        ctx.setLineDash(rec.cardId === 'decoy' ? [4, 4] : []);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawElintPings(ctx, engine) {
      var pings = engine.player.elintPings;
      if (!pings || pings.length === 0) return;
      ctx.save();
      for (var i = 0; i < pings.length; i++) {
        var p = pings[i];
        var t = p.age / p.maxAge;
        var pt = this.hexCenter(p.col, p.row);
        var radius = this.hexSize * (0.45 + t * 2.1);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 179, 53, ' + ((1 - t) * 0.82).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawRadarSweeps(ctx, activePlayerRadars, visibleEnemyRadars) {
      var allShown = activePlayerRadars.concat(visibleEnemyRadars);
      if (allShown.length === 0) return;

      ctx.save();
      for (var i = 0; i < allShown.length; i++) {
        var rad = allShown[i];
        var pt = this.hexCenter(rad.col, rad.row);
        var pixR = rad.range * this.hexSize * 1.42;
        var isPlayer = rad.faction === 'player';
        var baseColor = isPlayer
          ? (rad.meterWave ? '169, 133, 255' : '91, 198, 255')
          : (rad.meterWave ? '218, 122, 244' : '239, 69, 80');

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pixR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + baseColor + ', 0.28)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        var sweepWidth = rad.trackChannels >= 2 ? 0.36 : 0.48;
        var slices = 6;
        for (var s = 0; s < slices; s++) {
          var a0 = rad.sweepAngle - (sweepWidth * (s + 1)) / slices;
          var a1 = rad.sweepAngle - (sweepWidth * s) / slices;
          var alpha = (0.15 * (slices - s)) / slices;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.arc(pt.x, pt.y, pixR * 0.97, a0, a1);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + baseColor + ', ' + alpha.toFixed(3) + ')';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(
          pt.x + Math.cos(rad.sweepAngle) * pixR * 0.97,
          pt.y + Math.sin(rad.sweepAngle) * pixR * 0.97
        );
        ctx.strokeStyle = 'rgba(' + baseColor + ', 0.68)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawStructures(ctx, engine, replayFrame, isReplay) {
      var labels = [];
      this._drawHQ(ctx, engine.player.hq, isReplay ? replayFrame.playerHqHp : engine.player.hq.hp, true, isReplay, labels);

      if (engine.fogRevealed || engine.enemy.hq.revealedToEnemy) {
        this._drawHQ(ctx, engine.enemy.hq, isReplay ? replayFrame.enemyHqHp : engine.enemy.hq.hp, false, isReplay, labels);
      }

      for (var i = 0; i < engine.player.radars.length; i++) {
        var r = engine.player.radars[i];
        var snap = isReplay && replayFrame.playerRadars[i] ? replayFrame.playerRadars[i] : r;
        this._drawRadarStation(ctx, r, snap.alive, snap.active, true, isReplay, labels);
      }

      for (var j = 0; j < engine.enemy.radars.length; j++) {
        var er = engine.enemy.radars[j];
        if (!engine.fogRevealed && !er.revealedToEnemy) continue;
        var esnap = isReplay && replayFrame.enemyRadars[j] ? replayFrame.enemyRadars[j] : er;
        this._drawRadarStation(ctx, er, esnap.alive, esnap.active, false, isReplay, labels);
      }
    }

    _drawHQ(ctx, hq, hp, isPlayer, isReplay, labels) {
      var pt = this.hexCenter(hq.col, hq.row);
      var s = Math.max(10, this.hexSize * (this.isCompact ? 0.68 : 0.58));
      var alive = hp > 0;
      var color = isPlayer ? '#5bc6ff' : '#ef4550';

      ctx.save();
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = (Math.PI / 8) + (i * Math.PI) / 4;
        var px = pt.x + Math.cos(a) * s;
        var py = pt.y + Math.sin(a) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = alive
        ? (isPlayer ? 'rgba(12, 38, 54, 0.94)' : 'rgba(56, 14, 18, 0.94)')
        : 'rgba(26, 32, 38, 0.82)';
      ctx.fill();
      ctx.strokeStyle = (!isReplay && hq.hitFlash > 0) ? '#ffffff' : (alive ? color : '#5d6b78');
      ctx.lineWidth = alive ? 2.2 : 1.3;
      ctx.stroke();

      if (alive) {
        ctx.strokeStyle = '#eef6fa';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(pt.x - s * 0.34, pt.y + s * 0.22);
        ctx.lineTo(pt.x - s * 0.34, pt.y - s * 0.30);
        ctx.lineTo(pt.x + s * 0.30, pt.y - s * 0.12);
        ctx.lineTo(pt.x - s * 0.34, pt.y + s * 0.06);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pt.x - s * 0.44, pt.y + s * 0.32);
        ctx.lineTo(pt.x + s * 0.44, pt.y + s * 0.32);
        ctx.strokeStyle = color;
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#ef4550';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pt.x - 6, pt.y - 6); ctx.lineTo(pt.x + 6, pt.y + 6);
        ctx.moveTo(pt.x + 6, pt.y - 6); ctx.lineTo(pt.x - 6, pt.y + 6);
        ctx.stroke();
      }

      // Crisp Readable Label Plate above HQ
      var fontSz = this.isCompact ? 11 : 12;
      ctx.font = '700 ' + fontSz + 'px' + consoleFont;
      var lbl = isPlayer ? '我方基地' : '敌方基地';
      var lw = ctx.measureText(lbl).width + 10;
      var lh = fontSz + 5;
      var ly = pt.y - s - lh - 3;
      var lx = clamp(pt.x - lw * 0.5, 4, this.width - lw - 4);
      safeRoundRect(ctx, lx, ly, lw, lh, 3);
      ctx.fillStyle = 'rgba(8, 14, 18, 0.92)';
      ctx.fill();
      ctx.strokeStyle = alive ? color : '#52606d';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = alive ? color : '#8a99a8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, lx + lw * 0.5, ly + lh * 0.5 + 0.5);
      labels.push({ left: lx, right: lx + lw, top: ly, bottom: ly + lh });

      var barW = Math.max(24, this.hexSize * 1.24);
      var barH = 4.5;
      var bx = pt.x - barW * 0.5;
      var by = pt.y + s + 3;
      ctx.fillStyle = 'rgba(8, 12, 16, 0.92)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = hp > 50 ? '#35e0a1' : (hp > 0 ? '#f5b335' : '#43505c');
      ctx.fillRect(bx, by, barW * Math.max(0, hp / hq.maxHp), barH);
      ctx.restore();
    }

    _drawRadarStation(ctx, rad, alive, active, isPlayer, isReplay, labels) {
      var pt = this.hexCenter(rad.col, rad.row);
      var r = Math.max(8, this.hexSize * (this.isCompact ? 0.54 : 0.46));
      ctx.save();

      if (!alive) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20, 26, 32, 0.82)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 126, 142, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pt.x - 5, pt.y - 5); ctx.lineTo(pt.x + 5, pt.y + 5);
        ctx.moveTo(pt.x + 5, pt.y - 5); ctx.lineTo(pt.x - 5, pt.y + 5);
        ctx.strokeStyle = '#ef4550';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
        return;
      }

      var mainColor = isPlayer
        ? (rad.meterWave ? '#a985ff' : '#5bc6ff')
        : (rad.meterWave ? '#d87af4' : '#ef4550');

      if (!isReplay && rad.saturatedTimer > 0) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 1.65, 0, Math.PI * 2);
        ctx.strokeStyle = '#a985ff';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(11, 18, 24, 0.94)' : 'rgba(12, 16, 20, 0.82)';
      ctx.fill();
      ctx.strokeStyle = active ? mainColor : '#6c7e8c';
      ctx.lineWidth = active ? 2.2 : 1.5;
      if (!active) ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (rad.meterWave) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(rad.sweepAngle);
        ctx.strokeStyle = active ? '#efe2ff' : '#6c7e8c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
        ctx.moveTo(-r * 0.36, -r * 0.36); ctx.lineTo(-r * 0.36, r * 0.36);
        ctx.moveTo(r * 0.36, -r * 0.36); ctx.lineTo(r * 0.36, r * 0.36);
        ctx.stroke();
        ctx.restore();
      } else if (!isPlayer) {
        ctx.strokeStyle = active ? mainColor : '#6c7e8c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y - r * 0.19, r * 0.60, r * 0.24, 0.55, 0, Math.PI * 2);
        ctx.moveTo(pt.x - r * 0.48, pt.y - r * 0.29);
        ctx.quadraticCurveTo(pt.x - r * 0.37, pt.y + r * 0.25, pt.x + r * 0.42, pt.y + r * 0.18);
        ctx.moveTo(pt.x + r * 0.14, pt.y + r * 0.26);
        ctx.lineTo(pt.x + r * 0.18, pt.y + r * 0.53);
        ctx.moveTo(pt.x - r * 0.06, pt.y + r * 0.53);
        ctx.lineTo(pt.x + r * 0.42, pt.y + r * 0.53);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 0.54, rad.sweepAngle - 0.85, rad.sweepAngle + 0.85);
        ctx.strokeStyle = active ? '#edf6fc' : '#6c7e8c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = active ? mainColor : '#6c7e8c';
      ctx.fill();

      // Hardware channel LEDs
      var ch = rad.trackChannels;
      var lockedN = (!isReplay && active && rad.lockedUnitIds) ? rad.lockedUnitIds.length : 0;
      var pipGap = 6.5;
      var startX = pt.x - ((ch - 1) * pipGap) * 0.5;
      var pipY = pt.y + r + 5;
      for (var i = 0; i < ch; i++) {
        var px = startX + i * pipGap - 2;
        if (!active) ctx.fillStyle = '#2a343f';
        else if (i < lockedN) ctx.fillStyle = rad.saturatedTimer > 0 ? '#a985ff' : '#f5b335';
        else ctx.fillStyle = 'rgba(148, 174, 192, 0.58)';
        ctx.fillRect(px, pipY - 2, 4, 4);
      }

      var fontSize = this.isCompact ? 11 : 12;
      ctx.font = '700 ' + fontSize + 'px' + consoleFont;
      var label = isPlayer ? rad.code : '敌雷达';
      var labelWidth = ctx.measureText(label).width;
      var labelX = clamp(pt.x, labelWidth * .5 + 4, this.width - labelWidth * .5 - 4);
      var labelY = pt.y - r - 3;
      var left = labelX - labelWidth * .5;
      var right = labelX + labelWidth * .5;
      var overlap;
      do {
        overlap = labels.find(function (box) {
          return left < box.right + 3 && right > box.left - 3 && labelY > box.top - 3 && labelY - fontSize < box.bottom + 3;
        });
        if (overlap) labelY = overlap.top - 4;
      } while (overlap);
      labels.push({ left: left, right: right, top: labelY - fontSize, bottom: labelY });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = active ? mainColor : '#f5b335';
      ctx.strokeStyle = '#081618';
      ctx.lineWidth = 2.5;
      ctx.strokeText(label, labelX, labelY);
      ctx.fillText(label, labelX, labelY);

      if (!isReplay && isPlayer && active && rad.elintExposure > 0.25) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rad.elintExposure);
        ctx.strokeStyle = rad.elintExposure > 0.72 ? '#ef4550' : '#f5b335';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawSatellites(ctx, engine, replayFrame) {
      var sats = replayFrame ? replayFrame.satellites : engine.satellites;
      if (!sats || sats.length === 0) return;

      ctx.save();
      for (var i = 0; i < sats.length; i++) {
        var s = sats[i];
        var bounds = engine.getSatelliteScanBounds(s.centerCol, s.halfWidth);
        var pLeft = this.hexCenter(bounds.minCol, 0);
        var pRight = this.hexCenter(bounds.maxCol, 0);
        var x1 = pLeft.x - this.hexSize * 0.9;
        var x2 = pRight.x + this.hexSize * 0.9;
        var cx = (x1 + x2) * 0.5;

        var topY = this.originY - this.hexSize * 0.85;
        var botY = this.hexCenter(0, engine.rows - 1).y + this.hexSize;
        var beamY = topY + (botY - topY) * Math.min(1, s.progress);

        var isPlayer = s.faction === 'player';
        var tint = isPlayer ? '53, 224, 161' : '239, 69, 80';

        var grad = ctx.createLinearGradient(0, Math.max(topY, beamY - 125), 0, beamY);
        grad.addColorStop(0, 'rgba(' + tint + ', 0.03)');
        grad.addColorStop(1, 'rgba(' + tint + ', 0.28)');
        ctx.fillStyle = grad;
        ctx.fillRect(x1, topY, x2 - x1, Math.max(0, beamY - topY));

        ctx.strokeStyle = 'rgba(' + tint + ', 0.68)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, topY); ctx.lineTo(x1, botY);
        ctx.moveTo(x2, topY); ctx.lineTo(x2, botY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(' + tint + ', 0.96)';
        ctx.fillRect(x1, beamY - 2, x2 - x1, 4);

        // Vector Orbital Satellite Bus + Solar Wings
        ctx.save();
        ctx.translate(cx, beamY);
        ctx.fillStyle = '#0c141c';
        ctx.strokeStyle = isPlayer ? '#35e0a1' : '#ef4550';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-19, -4, 12, 8);
        ctx.strokeRect(-19, -4, 12, 8);
        ctx.fillRect(7, -4, 12, 8);
        ctx.strokeRect(7, -4, 12, 8);
        ctx.fillStyle = isPlayer ? '#35e0a1' : '#ef4550';
        ctx.fillRect(-5, -5.5, 10, 11);
        ctx.restore();

        var tag = isPlayer ? '卫星透雾扫描中' : '敌卫星过顶!';
        this._drawFloatingTag(ctx, cx, Math.max(topY + 18, beamY - 20), tag, isPlayer ? '#35e0a1' : '#ef4550');
      }
      ctx.restore();
    }

    _drawUnits(ctx, engine, replayFrame, showingRoute) {
      var units = replayFrame ? replayFrame.units : engine.units;
      if (!units || units.length === 0) return;

      for (var i = 0; i < units.length; i++) {
        var u = units[i];
        if (!engine.fogRevealed && u.faction === 'enemy') {
          var isDetected = u.detectedByEnemy || u.tutorialSead;
          var fogCell = engine.player.fog[HexGrid.keyOf(Math.round(u.xHex), Math.round(u.yHex))];
          var visuallySpotted = fogCell && fogCell.state === 'visible' && u.cardId !== 'stealth';
          if (!isDetected && !visuallySpotted) continue;
        }

        var pos = this.floatHexToPixel(u.xHex, u.yHex);

        if (!replayFrame && u.lockedByRadarId) {
          var lockOwner = u.faction === 'player' ? engine.enemy : engine.player;
          var lockRad = lockOwner.radars.find(function (r) { return r.id === u.lockedByRadarId && r.alive && r.active; });
          if (lockRad && (lockOwner.name === 'player' || lockRad.revealedToEnemy || engine.fogRevealed)) {
            var rp = this.hexCenter(lockRad.col, lockRad.row);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(rp.x, rp.y);
            ctx.lineTo(pos.x, pos.y);
            ctx.strokeStyle = u.faction === 'player' ? 'rgba(239, 69, 80, 0.62)' : 'rgba(91, 198, 255, 0.62)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (!replayFrame && u.trail && u.trail.length >= 2 && (u.faction === 'player' || engine.fogRevealed || u.tutorialSead)) {
          ctx.save();
          ctx.beginPath();
          var startIdx = Math.max(0, u.trail.length - 10);
          for (var j = startIdx; j < u.trail.length; j++) {
            var tp = this.hexCenter(u.trail[j].col, u.trail[j].row);
            if (j === startIdx) ctx.moveTo(tp.x, tp.y);
            else ctx.lineTo(tp.x, tp.y);
          }
          ctx.lineTo(pos.x, pos.y);
          ctx.strokeStyle = u.faction === 'player'
            ? (u.cardId === 'stealth' ? 'rgba(245, 179, 53, 0.52)' : (u.cardId === 'decoy' ? 'rgba(169, 133, 255, 0.48)' : 'rgba(91, 198, 255, 0.50)'))
            : (u.seadDeflected ? 'rgba(53, 224, 161, 0.72)' : 'rgba(239, 69, 80, 0.62)');
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }

        var angle = u.faction === 'player' ? 0 : Math.PI;
        if (!replayFrame && u.path && u.pathIndex < u.path.length - 1) {
          var curP = this.hexCenter(u.path[u.pathIndex].col, u.path[u.pathIndex].row);
          var nxtP = this.hexCenter(u.path[u.pathIndex + 1].col, u.path[u.pathIndex + 1].row);
          angle = Math.atan2(nxtP.y - curP.y, nxtP.x - curP.x);
        }

        this._drawAircraftSilhouette(ctx, pos.x, pos.y, angle, u, engine.time, showingRoute);
      }
    }

    _drawAircraftSilhouette(ctx, x, y, angle, u, timeSec, showingRoute) {
      var isPlayer = u.faction === 'player';
      var color = isPlayer
        ? (u.cardId === 'stealth' ? '#f5b335' : (u.cardId === 'decoy' ? '#a985ff' : '#5bc6ff'))
        : (u.seadDeflected ? '#35e0a1' : (u.cardId === 'decoy' ? '#f472b6' : '#ef4550'));
      var sc = this.isCompact ? 0.92 : 1.05;

      ctx.save();
      ctx.translate(x, y);

      if (isPlayer && u.inEnemyShadow && !u.detectedByEnemy) {
        var b = 13 * sc;
        var aura = 14 * sc + Math.sin(timeSec * 6) * 2;
        ctx.beginPath();
        ctx.arc(0, 0, aura, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(53, 224, 161, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(53, 224, 161, 0.94)';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-b, -b + 4); ctx.lineTo(-b, -b); ctx.lineTo(-b + 4, -b);
        ctx.moveTo(b - 4, -b); ctx.lineTo(b, -b); ctx.lineTo(b, -b + 4);
        ctx.moveTo(b, b - 4); ctx.lineTo(b, b); ctx.lineTo(b - 4, b);
        ctx.moveTo(-b + 4, b); ctx.lineTo(-b, b); ctx.lineTo(-b, b - 4);
        ctx.stroke();
      }

      if (u.exposeTimer > 0 || (isPlayer && u.detectedByEnemy)) {
        var rAlert = 15 * sc;
        ctx.strokeStyle = u.exposeTimer > 0 ? '#f5b335' : '#ef4550';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -rAlert); ctx.lineTo(rAlert, 0);
        ctx.lineTo(0, rAlert); ctx.lineTo(-rAlert, 0);
        ctx.closePath();
        ctx.stroke();
      }

      if (u.cardId === 'decoy') {
        var waveR = 9 + ((timeSec * 14) % 9);
        var waveA = 0.65 * (1 - (waveR - 9) / 9);
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(169, 133, 255, ' + waveA.toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.rotate(angle);
      ctx.scale(sc, sc);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#080c10';
      ctx.lineWidth = 1.2;

      if (u.cardId === 'stealth') {
        ctx.globalAlpha = (u.inEnemyShadow && !u.detectedByEnemy) ? 0.82 : 1.0;
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(6, 2.2);
        ctx.lineTo(4.2, 5.4);
        ctx.lineTo(2.2, 2.4);
        ctx.lineTo(-3.2, 9.6);
        ctx.lineTo(-6.2, 8.6);
        ctx.lineTo(-5.8, 3.2);
        ctx.lineTo(-10.5, 4.4);
        ctx.lineTo(-9.2, 1.4);
        ctx.lineTo(-9.2, -1.4);
        ctx.lineTo(-10.5, -4.4);
        ctx.lineTo(-5.8, -3.2);
        ctx.lineTo(-6.2, -8.6);
        ctx.lineTo(-3.2, -9.6);
        ctx.lineTo(2.2, -2.4);
        ctx.lineTo(4.2, -5.4);
        ctx.lineTo(6, -2.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (u.cardId === 'recon') {
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(3, 1.8);
        ctx.lineTo(-1.5, 11.5);
        ctx.lineTo(-4.2, 11.0);
        ctx.lineTo(-3.2, 2.0);
        ctx.lineTo(-9.5, 4.2);
        ctx.lineTo(-10.5, 3.0);
        ctx.lineTo(-7.2, 0);
        ctx.lineTo(-10.5, -3.0);
        ctx.lineTo(-9.5, -4.2);
        ctx.lineTo(-3.2, -2.0);
        ctx.lineTo(-4.2, -11.0);
        ctx.lineTo(-1.5, -11.5);
        ctx.lineTo(3, -1.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        var offsets = [[3, 0], [-4, -5], [-4, 5]];
        for (var k = 0; k < offsets.length; k++) {
          var ox = offsets[k][0];
          var oy = offsets[k][1];
          ctx.beginPath();
          ctx.moveTo(ox + 4.5, oy);
          ctx.lineTo(ox - 3.2, oy + 3.2);
          ctx.lineTo(ox - 1.4, oy);
          ctx.lineTo(ox - 3.2, oy - 3.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();

      if (showingRoute) return;
      if (isPlayer && u.exposeTimer > 0) {
        this._drawFloatingTag(ctx, x, y - 20, '投弹暴露', '#f5b335');
      } else if (isPlayer && u.inEnemyShadow && !u.detectedByEnemy) {
        this._drawFloatingTag(ctx, x, y - 19, '山影隐蔽', '#35e0a1');
      }
    }

    _drawMissiles(ctx, engine) {
      if (!engine.missiles || engine.missiles.length === 0) return;
      ctx.save();
      for (var i = 0; i < engine.missiles.length; i++) {
        var m = engine.missiles[i];
        var col = m.faction === 'player' ? '#5bc6ff' : '#ef4550';
        if (m.trail && m.trail.length >= 2) {
          ctx.beginPath();
          for (var j = 0; j < m.trail.length; j++) {
            var tp = this.floatHexToPixel(m.trail[j].x, m.trail[j].y);
            if (j === 0) ctx.moveTo(tp.x, tp.y);
            else ctx.lineTo(tp.x, tp.y);
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
        var head = this.floatHexToPixel(m.xHex, m.yHex);
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSatelliteTargetBand(ctx, engine, centerCol, guide) {
      var bounds = engine.getSatelliteScanBounds(centerCol, engine.player.cfg.satHalfWidth || 1);
      var pL = this.hexCenter(bounds.minCol, 0);
      var pR = this.hexCenter(bounds.maxCol, 0);
      var top = this.originY - this.hexSize * 0.85;
      var bottom = this.hexCenter(0, engine.rows - 1).y + this.hexSize;
      var left = pL.x - this.hexSize * 0.9;
      var width = (pR.x - pL.x) + this.hexSize * 1.8;

      ctx.save();
      ctx.fillStyle = guide ? 'rgba(244, 187, 96, 0.08)' : 'rgba(53, 224, 161, 0.18)';
      ctx.fillRect(left, top, width, bottom - top);
      ctx.strokeStyle = guide ? '#e9b660' : '#35e0a1';
      ctx.lineWidth = guide ? 1.4 : 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(left, top, width, bottom - top);
      if (guide) {
        ctx.fillStyle = '#f1c880';
        ctx.font = '700 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(HexGrid.hexLabel(centerCol, 0)[0], this.hexCenter(centerCol, 0).x, Math.max(10, this.originY - this.hexSize * 1.12));
      }
      ctx.restore();
    }

    _drawInteractiveOverlay(ctx, engine, state, shownEnemyNet) {
      var cardId = state.selectedCardId;
      if (!cardId) return;

      if (cardId === 'satellite') {
        var guideCol = engine.player.cfg.recommendedSatCol;
        if (typeof state.satPreviewCol === 'number') {
          this._drawSatelliteTargetBand(ctx, engine, state.satPreviewCol, false);
        } else {
          var hoverCol = state.hoverHex ? engine.getSatelliteScanColumn('player', state.hoverHex.col) : null;
          if (typeof guideCol === 'number') this._drawSatelliteTargetBand(ctx, engine, guideCol, true);
          if (hoverCol !== null && hoverCol !== guideCol) this._drawSatelliteTargetBand(ctx, engine, hoverCol, false);
        }
        return;
      }

      var fullPreviewPath = state.previewPath || [];
      var waypoints = state.waypoints || [];
      if (fullPreviewPath.length < 2) return;

      var cardColor = ScenariosData.CARDS[cardId] ? ScenariosData.CARDS[cardId].color : '#5bc6ff';
      var routeEval = state.previewEval || engine.evaluateRoutePreview(fullPreviewPath, cardId);
      var segRisks = routeEval.segmentRisks || [];
      var nodeR = clamp(this.hexSize * 0.18, 2.25, 4.3);

      ctx.save();
      // 3-Tier Risk-Coded Route Segments:
      // Emerald (#35e0a1) = Mountain Shadow / Safe | Amber (#f5b335) = Single-Radar Risk | Crimson (#ef4550) = High Danger
      for (var i = 1; i < fullPreviewPath.length; i++) {
        var prev = this.hexCenter(fullPreviewPath[i - 1].col, fullPreviewPath[i - 1].row);
        var cur = this.hexCenter(fullPreviewPath[i].col, fullPreviewPath[i].row);
        var risk = segRisks[i - 1] || 'safe';

        var segColor = '#35e0a1';
        var glowColor = null;
        if (risk === 'shadow') {
          segColor = '#35e0a1';
          glowColor = 'rgba(53, 224, 161, 0.30)';
        } else if (risk === 'safe') {
          segColor = '#35e0a1';
        } else if (risk === 'caution') {
          segColor = '#f5b335';
          glowColor = 'rgba(245, 179, 53, 0.24)';
        } else if (risk === 'danger') {
          segColor = '#ef4550';
          glowColor = 'rgba(239, 69, 80, 0.36)';
        }

        if (glowColor) {
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(cur.x, cur.y);
          ctx.strokeStyle = glowColor;
          ctx.lineWidth = 7.5;
          ctx.setLineDash([]);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(cur.x, cur.y);
        ctx.strokeStyle = segColor;
        ctx.lineWidth = risk === 'danger' ? nodeR * 0.82 : nodeR * 0.69;
        ctx.setLineDash(risk === 'danger' ? [5, 3] : [7, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(cur.x, cur.y, risk === 'danger' ? nodeR + 0.5 : nodeR, 0, Math.PI * 2);
        ctx.fillStyle = segColor;
        ctx.fill();
        ctx.strokeStyle = '#081014';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      // Draw crisp numbered waypoint circles & pulsing target bullseye on final destination
      for (var w = 0; w < waypoints.length; w++) {
        var wp = waypoints[w];
        var wpt = this.hexCenter(wp.col, wp.row);
        var isFinal = (w === waypoints.length - 1);

        if (isFinal) {
          var ringPulse = 0.5 + 0.5 * Math.sin(engine.time * 7);
          ctx.beginPath();
          ctx.arc(wpt.x, wpt.y, this.hexSize * (0.68 + ringPulse * 0.19), 0, Math.PI * 2);
          ctx.strokeStyle = '#e7d0a0';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          if (engine.isTutorial || engine.stats.playerSorties < 3) {
            this._drawFloatingTag(ctx, wpt.x, wpt.y - this.hexSize * 1.48, '点【确认出击】或再点此格', '#59f0b5');
          }
          continue;
        }

        ctx.beginPath();
        ctx.arc(wpt.x, wpt.y, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#0d181e';
        ctx.fill();
        ctx.strokeStyle = cardColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '900 11px Consolas, monospace';
        ctx.fillStyle = '#f4fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(w + 1), wpt.x, wpt.y + 0.5);
      }
      ctx.restore();
    }

    // =========================================================================
    // EFFORTLESS 3-STEP ONBOARDING GUIDED OVERLAYS
    // =========================================================================
    _drawTutorialOverlay(ctx, engine, state) {
      var tut = engine.tutorial;
      var pulse = 0.5 + 0.5 * Math.sin(engine.time * 5.6);
      var fastPulse = 0.5 + 0.5 * Math.sin(engine.time * 9.5);

      ctx.save();

      if (tut.step === 1 && !tut.satRevealedDone) {
        if (typeof state.satPreviewCol === 'number') {
          var ptPrev = this.hexCenter(state.satPreviewCol, 4);
          this._drawFloatingTag(ctx, ptPrev.x, ptPrev.y, '点【确认扫描】或再点此列', '#59f0b5');
          ctx.restore();
          return;
        }
        // Step 1: Glowing Red Ring over East Fog Target (13, 5) + Satellite Swath Guide!
        var target = tut.satTarget;
        var pt = this.hexCenter(target.col, target.row);
        var pL = this.hexCenter(12, 0);
        var pR = this.hexCenter(14, 0);
        var topY = this.originY - this.hexSize * 0.85;
        var botY = this.hexCenter(0, engine.rows - 1).y + this.hexSize;

        ctx.fillStyle = 'rgba(239, 69, 80, ' + (0.08 + pulse * 0.08).toFixed(3) + ')';
        ctx.fillRect(pL.x - this.hexSize * 0.85, topY, (pR.x - pL.x) + this.hexSize * 1.7, botY - topY);
        ctx.strokeStyle = 'rgba(255, 102, 114, ' + (0.55 + pulse * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(pL.x - this.hexSize * 0.85, topY, (pR.x - pL.x) + this.hexSize * 1.7, botY - topY);
        ctx.setLineDash([]);

        this._drawTargetHexReticle(ctx, pt.x, pt.y, '#ff5966', '① 点这里扫出敌军', pulse);
      } else if (tut.step === 2 && !tut.enemyRadarDestroyed) {
        // Visually annotate a revealed green mountain-shadow valley hex so player immediately grasps "radar shadow"
        var enemyNet = this._enemyNetCache;
        if (enemyNet && enemyNet.shadowed && enemyNet.shadowed.size > 0) {
          var shPt = null;
          for (var sc = 9; sc <= 11 && !shPt; sc++) {
            for (var sr = 3; sr <= 7 && !shPt; sr++) {
              if (enemyNet.shadowed.has(HexGrid.keyOf(sc, sr))) {
                shPt = this.hexCenter(sc, sr);
              }
            }
          }
          if (shPt) {
            this._drawFloatingTag(ctx, shPt.x, shPt.y + this.hexSize * 1.25, '绿色斜线 = 安全山影道', '#35e0a1');
          }
        }
        // Step 2: Highlight Enemy Radar E-1 directly (1-tap auto-routes through mountain shadow!)
        var ePos = tut.enemyRadarPos;
        var ePt = this.hexCenter(ePos.col, ePos.row);
        var hasPreview2 = state.waypoints && state.waypoints.length > 0;
        this._drawTargetHexReticle(ctx, ePt.x, ePt.y, '#f5b335', hasPreview2 ? '' : '② 点敌雷达！自动绕山炸它', pulse);
      } else if (tut.step === 3) {
        if (!tut.seadDeflected) {
          // Step 3A: Dramatic Crimson SEAD Homing Warning Vector!
          var seadUnit = engine.units.find(function (u) { return u.id === tut.seadUnitId && u.alive; });
          var pRad = engine.player.radars[0];
          if (seadUnit && pRad && pRad.alive) {
            var up = this.floatHexToPixel(seadUnit.xHex, seadUnit.yHex);
            var rp = this.hexCenter(pRad.col, pRad.row);

            ctx.beginPath();
            ctx.moveTo(up.x, up.y);
            ctx.lineTo(rp.x, rp.y);
            ctx.strokeStyle = 'rgba(255, 74, 86, ' + (0.72 + fastPulse * 0.28).toFixed(3) + ')';
            ctx.lineWidth = 3.2;
            ctx.setLineDash([8, 4]);
            ctx.lineDashOffset = (engine.time * 40) % 24;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.lineDashOffset = 0;

            ctx.beginPath();
            ctx.arc(rp.x, rp.y, this.hexSize * (0.95 + fastPulse * 0.4), 0, Math.PI * 2);
            ctx.strokeStyle = '#ff4a56';
            ctx.lineWidth = 2.8;
            ctx.stroke();

            this._drawFloatingTag(
              ctx,
              (up.x + rp.x) * 0.5,
              Math.min(up.y, rp.y) - 26,
              '③ 导弹顺雷达波袭来！立即关雷达',
              '#ff6672'
            );
          }
        } else if (engine.enemy.hq.alive) {
          // Step 3B: Enemy HQ undefended — tap to win!
          var hqPt = this.hexCenter(engine.enemy.hq.col, engine.enemy.hq.row);
          var hasPreview3 = state.waypoints && state.waypoints.length > 0;
          this._drawTargetHexReticle(ctx, hqPt.x, hqPt.y, '#ffc742', hasPreview3 ? '' : '④ 点敌基地！一击制胜', pulse);
        }
      }

      ctx.restore();
    }

    _wrapMapText(ctx, text, width) {
      var key = ctx.font + '|' + width + '|' + text;
      var cached = this._mapTextWrapCache.get(key);
      if (cached) return cached;

      var parts = text.match(/[【（「《]?(?:[A-Za-z0-9]+|[^\s])[，。！？、；：）】」》,.!?]?|\s+/gu) || [];
      var lines = [];
      var line = '';
      for (var i = 0; i < parts.length; i++) {
        var next = line + parts[i];
        if (line.trim() && ctx.measureText(next.trim()).width > width) {
          lines.push(line.trim());
          line = parts[i].trimStart();
        } else {
          line = next;
        }
      }
      if (line.trim()) lines.push(line.trim());

      if (this._mapTextWrapCache.size >= 48) this._mapTextWrapCache.clear();
      this._mapTextWrapCache.set(key, lines);
      return lines;
    }

    _drawChartCaption(ctx, text, position) {
      var lines = this._wrapMapText(ctx, text, position.width);
      var y = position.bottom ? position.y - (lines.length - 1) * position.lineHeight : position.y;
      ctx.textAlign = position.align;
      ctx.textBaseline = 'middle';
      for (var i = 0; i < lines.length; i++, y += position.lineHeight) {
        ctx.fillStyle = 'rgba(4, 12, 10, 0.82)';
        ctx.fillText(lines[i], position.x + 1, y + 1, position.width);
        ctx.fillStyle = position.color;
        ctx.fillText(lines[i], position.x, y, position.width);
      }
    }

    _drawChartGuidanceHUD(ctx, engine, state, showingRoute) {
      ctx.save();
      var fontSize = Math.max(10.5, Math.min(13, this.width * 0.016));
      var lineHeight = Math.ceil(fontSize * 1.25);
      var edge = 10;

      // 1. TOP DARK SEA MARGIN: Clear Plain-Chinese Objective (Left) + Native Nautical Map Key (Right)
      var goalText = '';
      if (engine.isTutorial && engine.tutorial) {
        var tut = engine.tutorial;
        if (tut.step === 1) goalText = '教学 1/3 · 目标：扫开东岸迷雾，找出敌方雷达与绿色山影盲区';
        else if (tut.step === 2) goalText = '教学 2/3 · 目标：派隐身机沿绿色山影绕后，炸毁敌方雷达';
        else if (tut.step === 3 && !tut.seadDeflected) goalText = '教学 3/3 · 警报：敌反辐射导弹锁定我方雷达！立即关机诱偏';
        else goalText = '教学 3/3 · 决胜：敌防空已毁！派隐身机直扑右岸敌基地取胜';
      } else if (engine.scenarioId === 'era2026') {
        var aliveR = engine.enemy.radars.filter(function (r) { return r.alive; }).length;
        goalText = aliveR >= 2
          ? ('目标：拆掉 ' + (aliveR - 1) + ' 座敌雷达破天网联锁 → 再贴山影炸毁敌基地')
          : '天网联锁已破！绿色山影恢复 → 隐身机直扑敌方基地取胜！';
      } else if (engine.scenarioId === 'era2008') {
        goalText = '目标：用卫星扫出东岸敌阵 → 隐身机贴绿色山影炸毁右岸敌基地';
      } else {
        goalText = '目标：先派侦察机找敌阵 → 再派隐身机贴绿色山影炸毁敌基地';
      }

      var topY = edge + fontSize / 2;
      var goalColor = (engine.isTutorial && engine.tutorial && engine.tutorial.step === 3 && !engine.tutorial.seadDeflected)
        ? '#ff858e' : '#eadcb7';
      var goalWidth = Math.max(1, this.width - edge - this.goalRightInset - 1);

      // The legend shares the first line when the objective fits beside it.
      var items = this.width >= 440 ? [
        { label: '山影安全', type: 'shadow' },
        { label: '敌雷达区', type: 'enemy' }
      ] : [];
      if (items.length && engine.scenario && engine.scenario.enemyConfig && engine.scenario.enemyConfig.multiStatic) {
        items.push({ label: '天网联锁', type: 'ms' });
      }
      var goalFont = '700 ' + fontSize + 'px' + consoleFont;
      var legendFont = '600 ' + (fontSize - 0.8) + 'px' + consoleFont;
      ctx.font = legendFont;
      var legendWidth = items.reduce(function (width, item) {
        return width + ctx.measureText(item.label).width + 27;
      }, 0);
      ctx.font = goalFont;
      if (ctx.measureText(goalText).width > goalWidth - legendWidth) {
        items = [];
        legendWidth = 0;
      }
      this._drawChartCaption(ctx, goalText, {
        x: edge, y: topY, width: goalWidth - legendWidth, lineHeight: lineHeight,
        align: 'left', color: goalColor
      });

      ctx.font = legendFont;
      ctx.textBaseline = 'middle';
      var cursorX = this.width - this.goalRightInset - 1;
      for (var i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        var lw = ctx.measureText(it.label).width;
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(4, 12, 10, 0.78)';
        ctx.fillText(it.label, cursorX + 1, topY + 1);
        ctx.fillStyle = '#d2c6a1';
        ctx.fillText(it.label, cursorX, topY);
        var sx = cursorX - lw - 15;
        var sy = topY - 5;
        if (it.type === 'shadow') {
          ctx.fillStyle = '#06261d';
          ctx.fillRect(sx, sy, 10, 10);
          ctx.strokeStyle = '#35e0a1';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx, sy, 10, 10);
          ctx.beginPath();
          ctx.moveTo(sx + 1, sy + 9); ctx.lineTo(sx + 9, sy + 1);
          ctx.stroke();
        } else if (it.type === 'enemy') {
          ctx.fillStyle = 'rgba(239, 69, 80, 0.42)';
          ctx.fillRect(sx, sy, 10, 10);
          ctx.strokeStyle = '#ef4550';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx, sy, 10, 10);
        } else {
          ctx.fillStyle = 'rgba(169, 133, 255, 0.42)';
          ctx.fillRect(sx, sy, 10, 10);
          ctx.strokeStyle = '#a985ff';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx, sy, 10, 10);
        }
        cursorX = sx - 12;
      }

      // 2. BOTTOM DARK SEA MARGIN: Live Contextual Unit/Button Explainer or Step Principle
      var bottomText = '';
      var bottomColor = 'rgba(222, 211, 174, 0.92)';
      var ctrl = state.hoverControl || (!showingRoute ? state.selectedCardId : null);

      if (ctrl === 'satellite') {
        bottomText = '【过顶卫星 · 3能量】无视迷雾与山峰，瞬间扫出东岸敌雷达与绿色山影安全道（点东岸选列）';
        bottomColor = '#a9f0cf';
      } else if (ctrl === 'stealth') {
        bottomText = '【隐身突击 · 4能量】主力攻击机！自动贴绿色山影盲区低空突防，炸毁敌雷达或敌方基地';
        bottomColor = '#ffd994';
      } else if (ctrl === 'recon') {
        bottomText = '【侦察机 · 2能量】低耗探路机，点亮迷雾里的敌雷达与敌基地坐标（1980无卫星开局必用）';
        bottomColor = '#9ee4ee';
      } else if (ctrl === 'decoy') {
        bottomText = '【诱饵蜂群 · 2能量】一次派出 3 架诱饵占满敌防空通道，掩护后续隐身机安全突防';
        bottomColor = '#dec6ff';
      } else if (ctrl === 'hero') {
        bottomText = '【大陶瓷主控键】不确定怎么打？按一下自动选最优兵种与绕山航线出击（未解锁可免费试 1 次）';
        bottomColor = '#ffe3a3';
      } else if (ctrl === 'autopilot') {
        bottomText = '【AI 全托管】开启后 AI 自动侦察、放诱饵、躲导弹并拆网通关，随时可点地图手动接管';
        bottomColor = '#9df5d3';
      } else if (ctrl === 'cheat') {
        bottomText = '【演习外挂】开启后无限能量 + 无限卫星（1980 也能扫）+ 我方基地无敌，轻松爽玩';
        bottomColor = '#ffd884';
      } else if (ctrl === 'emcon') {
        bottomText = '【雷达总开关】平时开机自动拦截敌机；敌反辐射导弹袭来时立刻关机（静默）即可诱偏坠海';
        bottomColor = '#a8e8f0';
      } else if (showingRoute) {
        bottomText = state.selectedCardId === 'satellite'
          ? '扫描列已选定！点击【确认扫描】（或再点一次此列）立即透雾抓拍'
          : '航线已自动贴合绿色山影！点击【确认出击】（或再点一次目标格）起飞';
        bottomColor = '#9df5d3';
      } else if (engine.isTutorial && engine.tutorial) {
        var t2 = engine.tutorial;
        if (t2.step === 1) {
          bottomText = t2.satRevealedDone
            ? '原理：绿色斜线是山峰挡住电磁波形成的安全盲区，隐身机贴着飞不易被敌雷达发现'
            : '操作：直接点地图上的红色【扫描区】（或按【卫星扫东岸】），用卫星扫开东岸迷雾！';
        } else if (t2.step === 2) {
          bottomText = '操作：直接点闪烁的【敌雷达】即可自动规划绿色山影航线；也可点4 枚兵种键手选';
        } else if (t2.step === 3 && !t2.seadDeflected) {
          bottomText = '原理：反辐射导弹沿我方雷达波寻的——立刻关雷达让它失明坠海！';
          bottomColor = '#ff9ba3';
        } else {
          bottomText = '操作：敌防空已瘫痪！直接点闪烁的【敌基地】派隐身机斩首即可完成教学！';
        }
      } else {
        var anyEnemyRevealed = engine.enemy.hq.revealedToEnemy || engine.enemy.radars.some(function (r) { return r.alive && r.revealedToEnemy; });
        bottomText = anyEnemyRevealed
          ? '操作：直点敌雷达/敌基地自动派隐身机绕山突袭 · 悬停兵种键看说明 · 也可点大键让 AI 代打'
          : '操作：先直点东岸迷雾自动侦察（或按【AI 试 1 次】看 AI 示范怎么打）';
      }

      if (bottomText) {
        ctx.font = '600 ' + fontSize + 'px' + consoleFont;
        this._drawChartCaption(ctx, bottomText, {
          x: this.width / 2, y: this.height - topY, width: Math.max(1, this.width - 2 * edge - 2),
          lineHeight: lineHeight, align: 'center', color: bottomColor, bottom: true
        });
      }

      ctx.restore();
    }

    _drawTargetHexReticle(ctx, cx, cy, color, label, pulse) {
      var r = this.hexSize * (1.05 + pulse * 0.30);
      ctx.save();
      this._traceHex(ctx, cx, cy, this.hexSize * 0.98);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.85 - pulse * 0.35;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.globalAlpha = 1;

      var tIn = this.hexSize * 0.58;
      var tOut = this.hexSize * 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - tOut, cy); ctx.lineTo(cx - tIn, cy);
      ctx.moveTo(cx + tIn, cy); ctx.lineTo(cx + tOut, cy);
      ctx.moveTo(cx, cy - tOut); ctx.lineTo(cx, cy - tIn);
      ctx.moveTo(cx, cy + tIn); ctx.lineTo(cx, cy + tOut);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (label) this._drawFloatingTag(ctx, cx, cy - this.hexSize * 1.55, label, color);
      ctx.restore();
    }

    _drawAiHintBeacon(ctx, engine, adv) {
      if (!adv) return;
      var pulse = 0.5 + 0.5 * Math.sin(engine.time * 4.8);
      ctx.save();
      if (adv.actionType === 'emcon') {
        var r0 = engine.player.radars.find(function (r) { return r.alive && r.active; });
        if (r0) {
          var rp = this.hexCenter(r0.col, r0.row);
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, this.hexSize * (1.0 + pulse * 0.35), 0, Math.PI * 2);
          ctx.strokeStyle = '#ff5a66';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          this._drawFloatingTag(ctx, rp.x, rp.y - this.hexSize * 1.5, '反辐射导弹来袭！立即关雷达', '#ff6b76');
        }
        ctx.restore();
        return;
      }
      if (!adv.target) {
        ctx.restore();
        return;
      }
      if (adv.actionType === 'satellite') {
        this._drawSatelliteTargetBand(ctx, engine, adv.target.col, true);
        var ptS = this.hexCenter(adv.target.col, Math.min(4, Math.floor(engine.rows * 0.4)));
        this._drawFloatingTag(ctx, ptS.x, ptS.y, '点这里 · 卫星扫迷雾', '#f5c76b');
      } else if (adv.actionType === 'route') {
        var pt = this.hexCenter(adv.target.col, adv.target.row);
        var isHq = engine.enemy.hq.col === adv.target.col && engine.enemy.hq.row === adv.target.row;
        var col = adv.cardId === 'decoy' ? '#d0adff' : (adv.cardId === 'recon' ? '#70d2ff' : '#f5c76b');
        var tag = adv.cardId === 'decoy'
          ? '先点【诱饵】再点此（或按大键）'
          : (adv.cardId === 'recon' ? '点这里 · 派侦察探路' : (isHq ? '点这里 · 隐身炸敌基地！' : '点这里 · 隐身绕山炸雷达'));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, this.hexSize * (0.95 + pulse * 0.28), 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.82 - pulse * 0.25;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        this._drawFloatingTag(ctx, pt.x, pt.y - this.hexSize * 1.48, tag, col);
      }
      ctx.restore();
    }

    _drawInterlockBrokenBanner(ctx, timer) {
      var alpha = Math.min(1, timer < 0.7 ? timer / 0.7 : 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      var text = '天网联锁瓦解！山影盲区恢复！';
      var fSz = this.isCompact ? 13.5 : 17;
      ctx.font = '800 ' + fSz + 'px' + consoleFont;
      var tw = ctx.measureText(text).width + 32;
      var th = fSz + 18;
      var bx = (this.width - tw) * 0.5;
      var by = Math.max(24, this.height * 0.14);
      safeRoundRect(ctx, bx, by, tw, th, 7);
      ctx.fillStyle = 'rgba(7, 26, 20, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#35e0a1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#a9ffe0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, this.width * 0.5, by + th * 0.5 + 0.5);
      ctx.restore();
    }

    _drawFloatingTag(ctx, cx, cy, text, color) {
      ctx.save();
      var fSz = this.isCompact ? 12.5 : 13.5;
      ctx.font = '700 ' + fSz + 'px' + consoleFont;
      var maxTextWidth = Math.max(1, this.width - 32);
      var lines = this._wrapMapText(ctx, text, maxTextWidth);
      var textWidth = lines.reduce(function (width, line) {
        return Math.max(width, ctx.measureText(line).width);
      }, 0);
      var tw = Math.min(maxTextWidth, textWidth) + 16;
      var lineHeight = fSz + 2;
      var th = fSz + (lines.length - 1) * lineHeight + 10;
      var clampedX = clamp(cx, tw * 0.5 + 8, this.width - tw * 0.5 - 8);
      var clampedY = clamp(cy, th * 0.5 + 6, this.height - th * 0.5 - 6);
      safeRoundRect(ctx, clampedX - tw * 0.5, clampedY - th * 0.5, tw, th, 5);
      ctx.fillStyle = 'rgba(8, 15, 19, 0.95)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var firstLineY = clampedY - (lines.length - 1) * lineHeight / 2 + 0.5;
      for (var i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], clampedX, firstLineY + i * lineHeight, maxTextWidth);
      }
      ctx.restore();
    }

    _drawEffects(ctx, engine, showingRoute) {
      if (!engine.effects || engine.effects.length === 0) return;
      ctx.save();
      for (var i = 0; i < engine.effects.length; i++) {
        var fx = engine.effects[i];
        var t = fx.age / fx.maxAge;
        var pt = this.floatHexToPixel(fx.xHex, fx.yHex);

        if (fx.type === 'explosion') {
          var baseRad = this.hexSize * fx.scale;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseRad * (0.28 + t * 1.75), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(245, 179, 53, ' + ((1 - t) * 0.88).toFixed(2) + ')';
          ctx.lineWidth = 2.6 * (1 - t * 0.6);
          ctx.stroke();

          if (t < 0.65) {
            var ft = t / 0.65;
            var g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, baseRad * (0.38 + ft * 0.80));
            g.addColorStop(0, 'rgba(255, 250, 224, ' + ((1 - ft) * 0.95).toFixed(2) + ')');
            g.addColorStop(0.5, 'rgba(245, 150, 38, ' + ((1 - ft) * 0.72).toFixed(2) + ')');
            g.addColorStop(1, 'rgba(239, 69, 80, 0)');
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseRad * (0.38 + ft * 0.80), 0, Math.PI * 2);
            ctx.fillStyle = g;
            ctx.fill();
          }

          ctx.strokeStyle = 'rgba(255, 226, 152, ' + ((1 - t) * 0.82).toFixed(2) + ')';
          ctx.lineWidth = 1.4;
          for (var k = 0; k < 8; k++) {
            var ang = k * (Math.PI / 4) + 0.3;
            var r0 = baseRad * (0.2 + t * 0.8);
            var r1 = baseRad * (0.48 + t * 1.35);
            ctx.beginPath();
            ctx.moveTo(pt.x + Math.cos(ang) * r0, pt.y + Math.sin(ang) * r0);
            ctx.lineTo(pt.x + Math.cos(ang) * r1, pt.y + Math.sin(ang) * r1);
            ctx.stroke();
          }
        } else if (fx.type === 'callout' && !showingRoute) {
          var yOff = -18 - t * 24;
          ctx.globalAlpha = Math.max(0, 1 - Math.pow(t, 2));
          this._drawFloatingTag(ctx, pt.x, pt.y + yOff, fx.text, fx.color);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

    _drawTruthRevealWatermark(ctx, engine, replayFrame) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 179, 53, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(3, 3, this.width - 6, this.height - 6);

      var t = replayFrame ? replayFrame.time : engine.time;
      var mins = Math.floor(t / 60);
      var secs = Math.floor(t % 60);
      var stamp = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
      this._drawFloatingTag(ctx, this.width * 0.5, 16, '全图解密复盘 · ' + stamp, '#f5b335');
      ctx.restore();
    }
  }

  // ===========================================================================
  // LIVE SIGNAL-SPECTRUM / ELINT WAVEFORM OSCILLOSCOPE RENDERER
  // ===========================================================================
  class SpectrumRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 274;
      this.height = 38;
      this.phase = 0;
      this.resize();
    }

    resize() {
      if (!this.canvas || !this.canvas.clientWidth || !this.canvas.clientHeight) return;
      this.width = this.canvas.clientWidth;
      this.height = this.canvas.clientHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    render(spec, dt) {
      if (!this.ctx || !this.canvas) return;
      if (this.canvas.offsetParent === null) return;

      this.phase += (dt || 0.016) * 4.5;

      var ctx = this.ctx;
      var W = this.width;
      var H = this.height;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      ctx.fillStyle = '#061012';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(53, 224, 161, 0.12)';
      ctx.lineWidth = 1;
      for (var x = 28; x < W; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5);
      ctx.moveTo(0, H * 0.82); ctx.lineTo(W, H * 0.82);
      ctx.stroke();

      var baseLine = H - 7;
      var strokeColor = '#35e0a1';
      var fillColor = 'rgba(53, 224, 161, 0.16)';
      if (spec.silent) {
        strokeColor = '#f5b335';
        fillColor = 'rgba(245, 179, 53, 0.14)';
      } else if (spec.hasSeadThreat) {
        strokeColor = '#ef4550';
        fillColor = 'rgba(239, 69, 80, 0.24)';
      } else if (spec.anySaturated || (spec.meterWave && spec.multiStatic)) {
        strokeColor = '#a985ff';
        fillColor = 'rgba(169, 133, 255, 0.22)';
      } else if (spec.maxElint > 0.65) {
        strokeColor = '#f5b335';
        fillColor = 'rgba(245, 179, 53, 0.20)';
      }

      var samples = 64;
      ctx.beginPath();
      ctx.moveTo(0, baseLine);
      for (var i = 0; i <= samples; i++) {
        var u = i / samples;
        var sx = u * W;
        var t = this.phase;
        var amp = 0;

        if (spec.silent) {
          amp = 1.4 + Math.abs(Math.sin(i * 2.1 + t * 1.4)) * 1.6;
        } else {
          amp = 2.6 + Math.abs(Math.sin(i * 3.7 + t * 2.4)) * 2.8;
          if (spec.meterWave) {
            amp += Math.exp(-Math.pow((u - 0.28) * 11, 2)) * (17 + Math.sin(t * 2.2) * 4);
            amp += Math.exp(-Math.pow((u - 0.66) * 9, 2)) * (spec.multiStatic ? 25 : 13);
          } else if (spec.trackChannels >= 2) {
            amp += Math.exp(-Math.pow((u - 0.34 - Math.sin(t * 0.7) * 0.08) * 20, 2)) * 21;
            amp += Math.exp(-Math.pow((u - 0.70 + Math.cos(t * 0.9) * 0.06) * 22, 2)) * 18;
          } else {
            var pulseGate = 0.55 + 0.45 * Math.sin(t * 1.8);
            amp += Math.exp(-Math.pow((u - 0.48) * 16, 2)) * 22 * pulseGate;
          }
          if (spec.hasSeadThreat) {
            amp += Math.exp(-Math.pow((u - 0.80) * 18, 2)) * (26 + Math.sin(t * 7) * 5);
          }
          if (spec.anySaturated) {
            amp += Math.abs(Math.sin(i * 1.9 + t * 5.2)) * 14;
          }
        }

        var y = clamp(baseLine - amp, 4, baseLine);
        ctx.lineTo(sx, y);
      }

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.lineTo(W, baseLine);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.restore();
    }
  }

  root.HexRenderer = HexRenderer;
  root.SpectrumRenderer = SpectrumRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
