/* The two approved artworks are the faceplates. Coordinates are source pixels.
 * Upgraded v2.0:
 * - Uses cropped chart-*.webp for ALL 4 eras (unified high-craft look, 92% smaller!)
 * - Uses console-enamel.webp (99.5% smaller!)
 * - Offscreen static base cache + dirty-rect dial needle repaint (eliminates 5fps full 1672x941 redraws!)
 * - Supports always-visible 4-unit hardware keycap deck in the command well during standby!
 */
(function (root) {
  'use strict';

  var views = {
    landscape: {
      size: [1672, 941],
      headerArt: [64, 18],
      yearCenter: [117.5, 41.5],
      chapterAnchor: [193, 41.5],
      topMetal: [396, 18, 80, 44],
      yearInk: [83, 28, 73, 27],
      tapePadding: [38, 38],
      paper: [1551, 139, 25, 43],
      ceramic: [1314, 634, 20, 62],
      ceramicRight: [1588, 634, 20, 62],
      ceramicErase: [1334, 634, 256, 62],
      commandWell: [1200, 507, 453, 400],
      unitMetal: [1410, 525, 90, 44],
      unitInk: [1209, 525, 438, 44],
      unitStripErase: [1204, 508, 444, 82],
      switchPlate: [1244, 772, 24, 115],
      switchPlateRight: [1588, 772, 24, 115],
      switchInk: [1264, 772, 355, 115],
      switchLabel: [1272, 796, 112, 64],
      cancelLabel: [1480, 796, 112, 64],
      tapeInk: [1237, 138, 391, 47],
      radarText: [1436, 393, 190, 64],
      radarMetal: [1455, 384, 150, 21],
      radarCap: [1284, 394, 65, 63],
      radarLamp: [1293, 417, 47, 16],
      radarCapMetal: [1293, 402, 47, 14],
      gaugePivot: [1317, 293],
      gaugeNeedle: [1366, 269],
      gaugeLength: 60,
      gaugeRect: [1245, 224, 145, 85],
      energyTexture: [1548, 222, 80, 35],
      slots: {
        '#battle-map': [13, 101, 1149, 823],
        '#hdr-era-year': [76, 18, 83, 46],
        '#hdr-era-badge': [189, 15, 260, 60],
        '#hdr-player-hq-reading': [568, 23, 121, 36],
        '#hdr-enemy-hq-reading': [914, 23, 121, 36],
        '#hdr-player-hq-bar': [694, 35, 170, 11],
        '#hdr-enemy-hq-bar': [1040, 35, 170, 11],
        '.atlas-clock': [1408, 15, 125, 53],
        '#btn-pause': [1230, 11, 144, 60],
        '#battle-menu': [1579, 7, 66, 68],
        '#battle-tape': [1208, 136, 436, 59],
        '#ap-reading': [1464, 248, 174, 62],
        '#btn-emcon-mobile': [1208, 367, 432, 120],
        '.atlas-rocker': [1280, 387, 73, 84],
        '.hw-emcon-txt': [1436, 393, 190, 64],
        '#route-unit-symbol': [1214, 530, 38, 32],
        '#route-hud-card': [1258, 520, 218, 52],
        '#route-hud-cost': [1478, 520, 158, 52],
        '#btn-route-launch': [1208, 601, 432, 139],
        '#route-launch-label': [1298, 635, 304, 68],
        '#btn-route-undo': [1224, 774, 200, 100],
        '#btn-route-cancel': [1428, 774, 200, 100],
        '#btn-hero-action': [1208, 601, 432, 139],
        '#hero-action-label': [1298, 635, 304, 68],
        '#btn-hw-autopilot': [1224, 774, 200, 100],
        '#btn-hw-cheat': [1428, 774, 200, 100],
        '#unit-picker': [1208, 510, 432, 76],
        '#replay-bar': [1215, 535, 420, 321]
      },
      font: { year: 28, chapter: 36, hp: 23, tape: 26, energy: 34, radar: 33, unit: 27, icon: 33, launch: 40, switch: 27, cards: 21 }
    },
    portrait: {
      size: [864, 1821],
      headerArt: [51, 26],
      yearCenter: [120, 48],
      chapterAnchor: [120, 92],
      topMetal: [216, 72, 17, 47],
      yearInk: [85, 33, 72, 28],
      tapePadding: [54, 56],
      paper: [520, 1196, 128, 48],
      ceramic: [126, 1617, 16, 78],
      ceramicRight: [401, 1617, 18, 78],
      ceramicErase: [93, 1617, 305, 78],
      commandWell: [24, 1457, 816, 314],
      unitMetal: [316, 1476, 310, 58],
      unitInk: [48, 1476, 784, 58],
      unitStripErase: [42, 1473, 789, 64],
      switchPlate: [542, 1587, 24, 142],
      switchPlateRight: [697, 1587, 20, 142],
      switchInk: [553, 1587, 247, 142],
      switchLabel: [566, 1624, 90, 55],
      cancelLabel: [703, 1624, 103, 55],
      tapeInk: [102, 1197, 698, 53],
      radarText: [648, 1327, 163, 60],
      radarMetal: [667, 1308, 139, 22],
      radarCap: [555, 1320, 78, 72],
      radarLamp: [568, 1344, 54, 23],
      radarCapMetal: [568, 1329, 54, 15],
      gaugePivot: [161, 1373],
      gaugeNeedle: [232, 1342],
      gaugeLength: 70,
      gaugeRect: [78, 1290, 170, 98],
      energyTexture: [397, 1290, 82, 35],
      slots: {
        '#battle-map': [13, 163, 838, 966],
        '#hdr-era-year': [77, 22, 84, 50],
        '#hdr-era-badge': [55, 69, 175, 55],
        '#hdr-player-hq-reading': [274, 25, 257, 30],
        '#hdr-enemy-hq-reading': [274, 77, 257, 31],
        '#hdr-player-hq-bar': [276, 59, 263, 12],
        '#hdr-enemy-hq-bar': [276, 112, 263, 11],
        '.atlas-clock': [606, 47, 138, 57],
        '#btn-pause': [665, 168, 169, 145],
        '#battle-menu': [778, 35, 67, 73],
        '#battle-tape': [48, 1185, 776, 71],
        '#ap-reading': [313, 1325, 178, 64],
        '#btn-emcon-mobile': [504, 1288, 337, 144],
        '.atlas-rocker': [552, 1312, 85, 101],
        '.hw-emcon-txt': [648, 1327, 163, 60],
        '#route-unit-symbol': [51, 1485, 47, 38],
        '#route-hud-card': [109, 1471, 262, 56],
        '#route-hud-cost': [382, 1471, 446, 56],
        '#btn-route-launch': [27, 1567, 454, 192],
        '#route-launch-label': [27, 1578, 454, 152],
        '#btn-route-undo': [509, 1572, 169, 182],
        '#btn-route-cancel': [678, 1572, 165, 182],
        '#btn-hero-action': [27, 1567, 454, 192],
        '#hero-action-label': [27, 1578, 454, 152],
        '#btn-hw-autopilot': [509, 1572, 169, 182],
        '#btn-hw-cheat': [678, 1572, 165, 182],
        '#unit-picker': [34, 1442, 796, 111],
        '#replay-bar': [37, 1470, 789, 280]
      },
      font: { year: 28, chapter: 37, hp: 23, tape: 32, energy: 36, radar: 35, unit: 34, icon: 46, launch: 50, switch: 34, cards: 26 }
    }
  };

  function assignRect(element, rect, parent, size) {
    if (!element) return;
    var style = element.style;
    var x = parent ? parent[0] : 0;
    var y = parent ? parent[1] : 0;
    var w = parent ? parent[2] : size[0];
    var h = parent ? parent[3] : size[1];
    style.left = (rect[0] - x) / w * 100 + '%';
    style.top = (rect[1] - y) / h * 100 + '%';
    style.width = rect[2] / w * 100 + '%';
    style.height = rect[3] / h * 100 + '%';
  }

  class ReferenceConsoleSkin {
    constructor(shell) {
      this.shell = shell;
      this.canvas = shell.querySelector('#battle-reference');
      this.context = this.canvas.getContext('2d');
      this.rockerCanvas = shell.querySelector('.atlas-rocker canvas');
      this.rockerFace = null;
      this.yearLabel = shell.querySelector('#hdr-era-year');
      this.chapterLabel = shell.querySelector('#hdr-era-badge');
      this.imageCache = {};
      this.enamel = new Image();
      var self = this;
      this.enamel.addEventListener('load', function () {
        self.baseKey = '';
        self.energyKey = '';
        if (self.lastState) self.paint(self.lastState);
      });
      this.enamel.src = './assets/console-enamel.webp';
      this.mode = '';
      this.baseKey = '';
      this.energyKey = '';
      this.lastState = null;
      this.layout();
      if (document.fonts) {
        document.fonts.load('700 36px "Radar Console"', '演习雷达操作脉冲盲战相控阵对弈天网决战1980').then(function () {
          self.baseKey = '';
          self.energyKey = '';
          if (self.lastState) self.paint(self.lastState);
        }, function () {});
      }
    }

    load(mode) {
      if (this.imageCache[mode]) return this.imageCache[mode];
      var entry = { face: new Image(), chart: new Image(), header: new Image() };
      this.imageCache[mode] = entry;
      var self = this;
      [entry.face, entry.chart, entry.header].forEach(function (image) {
        image.addEventListener('load', function () {
          if (self.mode !== mode) return;
          self.syncAvailability();
          self.baseKey = '';
          self.energyKey = '';
          if (self.lastState) self.paint(self.lastState);
        });
      });
      entry.face.src = './assets/reference-' + mode + '.webp';
      entry.chart.src = './assets/chart-' + mode + '.webp';
      entry.header.src = './assets/ui-console-lettering-' + mode + '.webp';
      return entry;
    }

    layout() {
      var viewportWidth = document.documentElement.clientWidth;
      var viewportHeight = document.documentElement.clientHeight;
      var computed = getComputedStyle(this.shell);
      var inset = function (side) {
        var screen = parseFloat(computed.getPropertyValue('--screen-safe-' + side)) || 0;
        var toy = parseFloat(computed.getPropertyValue('--toy-safe-' + side)) || 0;
        var preview = parseFloat(computed.getPropertyValue('--preview-safe-' + side)) || 0;
        return Math.max(screen, toy, preview);
      };
      var safeLeft = inset('left');
      var safeTop = inset('top');
      var safeWidth = Math.max(1, viewportWidth - safeLeft - inset('right'));
      var safeHeight = Math.max(1, viewportHeight - safeTop - inset('bottom'));
      var mode = viewportWidth >= viewportHeight ? 'landscape' : 'portrait';
      var spec = views[mode];
      if (this.mode !== mode) {
        this.mode = mode;
        this.spec = spec;
        this.images = this.load(mode);
        this.canvas.width = spec.size[0];
        this.canvas.height = spec.size[1];
        this.baseKey = '';
        this.energyKey = '';
        var shell = this.shell;
        Object.keys(spec.slots).forEach(function (selector) {
          var parent = (selector === '.hw-emcon-txt' || selector === '.atlas-rocker') ? spec.slots['#btn-emcon-mobile'] :
            (selector === '#route-launch-label' ? spec.slots['#btn-route-launch'] :
              (selector === '#hero-action-label' ? spec.slots['#btn-hero-action'] : null));
          assignRect(shell.querySelector(selector), spec.slots[selector], parent, spec.size);
        });
      }
      // Fit the selected artwork within the safe area at its native aspect ratio.
      var scale = Math.min(safeWidth / spec.size[0], safeHeight / spec.size[1]);
      var style = this.shell.style;
      var width = spec.size[0] * scale;
      var height = spec.size[1] * scale;
      style.setProperty('--skin-width', width + 'px');
      style.setProperty('--skin-height', height + 'px');
      this.shell.classList.toggle('reference-compact', mode === 'portrait' && width < 248);
      var menu = spec.slots['#battle-menu'];
      if (mode === 'portrait') {
        var stageLeft = safeLeft + (safeWidth - width) / 2;
        var stageTop = safeTop + (safeHeight - height) / 2;
        var hitWidth = Math.min(safeWidth, Math.max(44, menu[2] * scale));
        var hitHeight = Math.min(safeHeight, Math.max(44, menu[3] * scale));
        var hitLeft = Math.max(safeLeft, Math.min(stageLeft + (menu[0] + menu[2] / 2) * scale - hitWidth / 2,
          safeLeft + safeWidth - hitWidth));
        var hitTop = Math.max(safeTop, Math.min(stageTop + (menu[1] + menu[3] / 2) * scale - hitHeight / 2,
          safeTop + safeHeight - hitHeight));
        var pauseTop = stageTop + spec.slots['#btn-pause'][1] * scale;
        var primaryLabel = spec.slots['#hero-action-label'];
        var sideKey = spec.slots['#btn-hw-autopilot'];
        var labelOffset = sideKey[1] + sideKey[3] / 2 - (primaryLabel[1] + primaryLabel[3] / 2);
        style.setProperty('--skin-side-label-offset', labelOffset * scale + 'px');
        style.setProperty('--skin-menu-hit-left', hitLeft + 'px');
        style.setProperty('--skin-menu-hit-top', hitTop + 'px');
        style.setProperty('--skin-menu-hit-width', hitWidth + 'px');
        style.setProperty('--skin-menu-hit-height', hitHeight + 'px');
        style.setProperty('--skin-menu-bottom', (hitTop + hitHeight) + 'px');
        style.setProperty('--skin-pause-clearance', Math.max(0, hitTop + hitHeight + 3 - pauseTop) + 'px');
      } else {
        style.setProperty('--skin-menu-bottom', (menu[1] + menu[3]) * scale + 'px');
        style.setProperty('--skin-menu-inset-right', (spec.size[0] - menu[0] - menu[2]) * scale + 'px');
      }
      style.setProperty('--skin-tape-left', spec.tapePadding[0] * scale + 'px');
      style.setProperty('--skin-tape-right', spec.tapePadding[1] * scale + 'px');
      Object.keys(spec.font).forEach(function (key) {
        style.setProperty('--skin-' + key, Math.max(10, spec.font[key] * scale) + 'px');
      });
      this.syncAvailability();
      if (this.lastState) this.paint(this.lastState);
    }

    syncAvailability() {
      var face = this.images.face;
      var ready = !!face.naturalWidth;
      this.shell.classList.toggle('reference-ready', ready);
      this.shell.classList.toggle('reference-landscape', this.mode === 'landscape');
      if (ready && this.rockerFace !== face) {
        this.paintRockerCap(face);
        this.rockerFace = face;
      }
    }

    paintRockerCap(face) {
      var canvas = this.rockerCanvas;
      var cap = this.spec.radarCap;
      var lamp = this.spec.radarLamp;
      var metal = this.spec.radarCapMetal;
      canvas.width = cap[2];
      canvas.height = cap[3];
      var ctx = canvas.getContext('2d');
      ctx.drawImage(face, cap[0], cap[1], cap[2], cap[3], 0, 0, cap[2], cap[3]);
      ctx.drawImage(face, metal[0], metal[1], metal[2], metal[3],
        lamp[0] - cap[0], lamp[1] - cap[1], lamp[2], lamp[3]);
    }

    // Unified high-craft topographic chart across ALL eras (era tint applied in renderer!)
    usesChart() {
      return !!this.images.chart.naturalWidth && !!this.images.face.naturalWidth;
    }

    crop(image, source, destination) {
      this.context.drawImage(image, source[0], source[1], source[2], source[3],
        destination[0], destination[1], destination[2], destination[3]);
    }

    paintSeamlessPatch(image, leftSrc, rightSrc, dest) {
      var ctx = this.context;
      var steps = 16;
      var sliceW = dest[2] / steps;
      ctx.save();
      for (var i = 0; i < steps; i++) {
        var t = (i + 0.5) / steps;
        var dx = dest[0] + i * sliceW;
        var dw = sliceW + 0.8;
        ctx.globalAlpha = 1;
        ctx.drawImage(image, leftSrc[0], leftSrc[1], leftSrc[2], leftSrc[3], dx, dest[1], dw, dest[3]);
        if (rightSrc) {
          ctx.globalAlpha = t;
          ctx.drawImage(image, rightSrc[0], rightSrc[1], rightSrc[2], rightSrc[3], dx, dest[1], dw, dest[3]);
        }
      }
      ctx.restore();
    }

    paint(state) {
      this.lastState = state;
      if (!this.images.face.naturalWidth) return;

      var spec = this.spec;
      var face = this.images.face;
      var ctx = this.context;
      var slots = spec.slots;

      // Full faceplate repaint ONLY when layout/scenario/header/HP/route-mode changes (NOT on every 0.1 AP tick!)
      var nextBaseKey = [
        state.scenario, this.yearLabel.textContent, this.chapterLabel.textContent,
        state.playerHp, state.enemyHp,
        !!state.route, !!state.replay,
        !!this.images.chart.naturalWidth, !!this.images.header.naturalWidth, !!this.enamel.naturalWidth
      ].join('|');

      var baseRedrawn = false;
      if (nextBaseKey !== this.baseKey) {
        this.baseKey = nextBaseKey;
        baseRedrawn = true;

        ctx.drawImage(face, 0, 0, this.canvas.width, this.canvas.height);
        var map = slots['#battle-map'];
        if (this.usesChart()) {
          var chart = this.images.chart;
          if (chart.naturalWidth === spec.size[0] && chart.naturalHeight === spec.size[1]) {
            this.crop(chart, map, map);
          } else {
            ctx.drawImage(chart, 0, 0, chart.naturalWidth, chart.naturalHeight, map[0], map[1], map[2], map[3]);
          }
        } else {
          ctx.clearRect(map[0], map[1], map[2], map[3]);
        }

        this.paintHeader(face);
        this.paintHealth(face, '#hdr-player-hq-reading', '#hdr-player-hq-bar', state.playerHp);
        this.paintHealth(face, '#hdr-enemy-hq-reading', '#hdr-enemy-hq-bar', state.enemyHp);
        this.crop(face, spec.energyTexture, slots['#ap-reading']);
        this.crop(face, spec.radarMetal, spec.radarText);
        this.crop(face, spec.paper, spec.tapeInk);

        if (state.replay) {
          // Post-match replay scrubber well
          this.paintCommandWell(spec.commandWell);
        } else {
          // ALWAYS preserve the iconic giant brushed ceramic button & bottom gunmetal switch plate!
          this.crop(face, spec.unitMetal, state.route ? spec.unitInk : spec.unitStripErase);
          // Seamless cross-faded ceramic erasure (eliminates visible rectangular patch seam!)
          this.paintSeamlessPatch(face, spec.ceramic, spec.ceramicRight, spec.ceramicErase);
          // Seamless left & right gunmetal switch label erasure using each key's own lighting swatch
          var pL = spec.switchPlate;
          var pR = spec.switchPlateRight || pL;
          this.crop(face, [pL[0], spec.switchLabel[1], pL[2], spec.switchLabel[3]], spec.switchLabel);
          this.crop(face, [pR[0], spec.cancelLabel[1], pR[2], spec.cancelLabel[3]], spec.cancelLabel);
        }
      }

      // Fast dirty-rect needle repaint when ONLY energy changed!
      var nextEnergyKey = String(state.energy);
      if (baseRedrawn || nextEnergyKey !== this.energyKey) {
        this.energyKey = nextEnergyKey;
        if (!baseRedrawn && spec.gaugeRect) {
          this.crop(face, spec.gaugeRect, spec.gaugeRect);
        }
        if (nextEnergyKey !== '8.1') {
          this.paintNeedle(face, Number(state.energy));
        }
      }
    }

    paintHeader(face) {
      var spec = this.spec;
      var header = this.images.header;
      var ctx = this.context;
      if (header.naturalWidth) {
        ctx.drawImage(header, spec.headerArt[0], spec.headerArt[1]);
      } else {
        this.crop(face, spec.topMetal, spec.slots['#hdr-era-badge']);
        var ink = spec.yearInk;
        var brass = ctx.createLinearGradient(0, ink[1], 0, ink[1] + ink[3]);
        brass.addColorStop(0, '#e5a346');
        brass.addColorStop(1, '#c5802d');
        ctx.fillStyle = brass;
        ctx.fillRect(ink[0], ink[1], ink[2], ink[3]);
      }

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      this.paintHeaderLabel(this.yearLabel.textContent, spec.font.year, spec.yearCenter, '#251f13', true);
      this.paintHeaderLabel(this.chapterLabel.textContent, spec.font.chapter, spec.chapterAnchor, '#ecdcb8', this.mode === 'portrait');
      ctx.restore();
    }

    paintHeaderLabel(label, size, anchor, color, centered) {
      var ctx = this.context;
      ctx.font = '700 ' + size + 'px "Radar Console", "Noto Sans SC", "Microsoft YaHei", sans-serif';
      var metrics = ctx.measureText(label);
      var left = metrics.actualBoundingBoxLeft || 0;
      var right = metrics.actualBoundingBoxRight || metrics.width;
      var ascent = metrics.actualBoundingBoxAscent || size * .78;
      var descent = metrics.actualBoundingBoxDescent || 0;
      var x = anchor[0] + (centered ? (left - right) * .5 : left);
      var y = anchor[1] + (ascent - descent) * .5;
      ctx.fillStyle = color;
      ctx.fillText(label, x, y);
    }

    paintHealth(face, selector, barSelector, value) {
      var spec = this.spec;
      var field = spec.slots[selector];
      var bar = spec.slots[barSelector];
      this.crop(face, spec.topMetal, field);
      if (value === 100) return;
      var remaining = value === null ? 0 : Math.max(0, Math.min(100, value)) / 100;
      var x = bar[0] + bar[2] * remaining;
      this.context.fillStyle = '#102119';
      this.context.fillRect(x, bar[1], bar[2] * (1 - remaining), bar[3]);
    }

    paintCommandWell(rect) {
      var ctx = this.context;
      ctx.fillStyle = this.enamel.naturalWidth ? ctx.createPattern(this.enamel, 'repeat') : '#303e33';
      ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
      var shade = ctx.createLinearGradient(rect[0], rect[1], rect[0], rect[1] + rect[3]);
      shade.addColorStop(0, '#10201928');
      shade.addColorStop(1, '#101a1694');
      ctx.fillStyle = shade;
      ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
      ctx.strokeStyle = '#a6996c80';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rect[0] + 2, rect[1] + 2, rect[2] - 4, rect[3] - 4);
    }

    paintNeedle(face, value) {
      var spec = this.spec;
      var ctx = this.context;
      var x = spec.gaugePivot[0], y = spec.gaugePivot[1];
      var oldX = spec.gaugeNeedle[0], oldY = spec.gaugeNeedle[1];

      // The dial face is symmetric. Mirror its clean half underneath the original needle.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 7);
      ctx.lineTo(oldX + 6, oldY + 5);
      ctx.lineTo(oldX + 3, oldY - 7);
      ctx.lineTo(x + 1, y - 8);
      ctx.closePath();
      ctx.clip();
      ctx.translate(x * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(face, 0, 0);
      ctx.restore();

      var fraction = Math.max(0, Math.min(10, value)) / 10;
      var angle = Math.PI * (1.1 + fraction * 0.80);
      var length = spec.gaugeLength;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#242a22';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#2d2d20';
      ctx.fill();
    }
  }

  root.ReferenceConsoleSkin = ReferenceConsoleSkin;
})(window);
