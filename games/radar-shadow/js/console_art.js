/* ============================================================================
 * 雷达暗影：1980→2026  |  js/console_art.js
 * Handcrafted Military Aviation & Coastal Radar Airbase Diorama (Title Screen),
 * Glowing Emerald Inset Radar Scope, Warm Amber Backlit Analog Circular Dials
 * with Real Moving Needles, Glowing Amber 7-Segment LED Readout, & Legacy
 * WebView-Safe drawRoundRect Helper (custom quadraticCurveTo implementation).
 * ============================================================================ */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  /**
   * Legacy WebView-Safe Rounded Rectangle Path Helper.
   * Safe on iOS 13+ WKWebView and older Android WebView.
   */
  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = typeof r === 'number' ? r : 0;
    if (rad < 0) rad = 0;
    if (rad > w * 0.5) rad = w * 0.5;
    if (rad > h * 0.5) rad = h * 0.5;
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

  // ============================================================================
  // 1. HANDCRAFTED MILITARY AVIATION & COASTAL RADAR AIRBASE DIORAMA RENDERER
  //    Inspired by classic bold-outlined military aviation dioramas:
  //    Olive-dusk sky, drifting cloud bank, layered coastal mountains, lattice
  //    radar watchtower with rotating dish, armored coastal command bunker,
  //    corrugated Quonset hangar, SAM launcher, and patrolling aircraft!
  // ============================================================================
  class TitleDioramaRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      // Patrolling aircraft fleet with distinct silhouettes & parallax speeds
      this.aircraft = [
        { type: 'awacs', x: 0.16, y: 0.24, speed: 0.011, scale: 1.05, dir: 1 },
        { type: 'airship', x: 0.80, y: 0.20, speed: -0.007, scale: 1.0, dir: -1 },
        { type: 'stealth', x: 0.62, y: 0.42, speed: -0.036, scale: 0.92, dir: -1 },
        { type: 'stealth', x: 0.34, y: 0.48, speed: 0.042, scale: 0.78, dir: 1 },
        { type: 'recon', x: 0.50, y: 0.34, speed: 0.026, scale: 0.82, dir: 1 }
      ];

      this.birds = [
        { x: 0.31, y: 0.14, phase: 0.0, s: 1.0 },
        { x: 0.36, y: 0.18, phase: 1.2, s: 0.9 },
        { x: 0.41, y: 0.15, phase: 2.3, s: 0.85 },
        { x: 0.45, y: 0.20, phase: 0.7, s: 0.8 }
      ];

      this.resize();
    }

    resize() {
      if (!this.canvas) return;
      var parent = this.canvas.parentElement;
      var rect = parent ? parent.getBoundingClientRect() : null;
      var w = (rect && rect.width > 100) ? rect.width : window.innerWidth;
      var h = (rect && rect.height > 100) ? rect.height : window.innerHeight;
      this.width = Math.max(320, Math.floor(w || 1280));
      this.height = Math.max(480, Math.floor(h || 720));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    render(dt) {
      if (!this.ctx || !this.canvas) return;
      var curW = Math.max(320, Math.floor(window.innerWidth || 1280));
      var curH = Math.max(480, Math.floor(window.innerHeight || 720));
      if (Math.abs(curW - this.width) >= 4 || Math.abs(curH - this.height) >= 4) {
        this.resize();
      }

      var step = dt === 0 ? 0 : Math.min(0.05, Math.max(0.001, dt || 0.016));
      this.time += step;

      var ctx = this.ctx;
      var W = this.width;
      var H = this.height;
      var isPortrait = W < 700;
      var horizonY = isPortrait ? H * 0.69 : H * 0.67;
      var groundY = isPortrait ? H * 0.79 : H * 0.79;
      var sc = clamp(Math.min(W / 1200, H / 720), 0.56, 1.15);

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Atmospheric Olive-Dusk Illustrated Sky
      var skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#969c84');
      skyGrad.addColorStop(0.45, '#babca6');
      skyGrad.addColorStop(0.82, '#d5d5c1');
      skyGrad.addColorStop(1, '#e6e2cb');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle warm coastal dusk sun halo
      var sunX = W * 0.52;
      var sunY = horizonY * 0.88;
      var sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.max(W, H) * 0.42);
      sunGrad.addColorStop(0, 'rgba(255, 240, 198, 0.45)');
      sunGrad.addColorStop(0.5, 'rgba(244, 212, 148, 0.16)');
      sunGrad.addColorStop(1, 'rgba(244, 212, 148, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, horizonY + 40);

      // 2. Drifting Puff-Lobe Cream Cloud Deck along the Horizon
      this._drawCloudDeck(ctx, W, horizonY, sc);

      // 3. Drifting Seabird Flock
      this._drawBirds(ctx, W, H, sc);

      // 4. Layered Coastal Mountain Silhouettes (3 Parallax Tiers)
      this._drawMountains(ctx, W, horizonY, groundY, sc);

      // 5. Mid-Sky & Upper-Sky Handcrafted Aircraft Formations
      this._updateAndDrawFleet(ctx, W, horizonY, step, sc, isPortrait);

      // 6. Dark Olive Foreground Ridge + Hand-Drawn Trees + Mobile SAM Launcher
      this._drawForegroundRidge(ctx, W, groundY, sc, isPortrait);

      // 7. Olive Airbase Apron Ground + Coastal Runway Strip
      this._drawAirbaseGround(ctx, W, H, groundY, sc);

      // 8. Detailed Airbase Structures: Command Bunker (Left), Radar Watchtower (Left-Mid), Quonset Hangar (Right)
      this._drawCommandBunker(ctx, isPortrait ? W * 0.13 : W * 0.14, groundY + 12 * sc, sc * (isPortrait ? 0.92 : 1.05));
      this._drawRadarWatchtower(ctx, isPortrait ? W * 0.34 : W * 0.31, groundY + 10 * sc, sc * (isPortrait ? 0.96 : 1.08));
      this._drawQuonsetHangar(ctx, isPortrait ? W * 0.85 : W * 0.87, groundY + 14 * sc, sc * (isPortrait ? 0.88 : 1.05));

      // Subtle atmospheric ink vignette around extreme outer border for framing
      var vig = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      vig.addColorStop(0, 'rgba(18, 26, 20, 0)');
      vig.addColorStop(1, 'rgba(12, 20, 18, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      ctx.restore();
    }

    _drawCloudDeck(ctx, W, horizonY, sc) {
      ctx.save();
      var drift1 = (this.time * 9) % (W + 320);
      var baseY = horizonY - 22 * sc;

      // Back cloud wall (warm cream)
      ctx.fillStyle = '#f3f2e6';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 30);
      var spacing = 78 * sc;
      var count = Math.ceil((W + 400) / spacing) + 2;
      for (var i = -2; i < count; i++) {
        var cx = i * spacing - (drift1 % spacing);
        var puffR = (30 + ((i * 37 + 19) & 15)) * sc;
        var cy = baseY - ((i * 23) % 18) * sc;
        ctx.arc(cx, cy, puffR, Math.PI, 0, false);
      }
      ctx.lineTo(W + 120, horizonY + 30);
      ctx.closePath();
      ctx.fill();

      // Subtle shaded cloud belly band
      ctx.fillStyle = '#dadac8';
      ctx.fillRect(0, baseY + 6 * sc, W, 38 * sc);

      // Crisp upper cloud rim accent
      ctx.strokeStyle = 'rgba(72, 78, 60, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var j = -2; j < count; j++) {
        var cx2 = j * spacing - (drift1 % spacing);
        var puffR2 = (30 + ((j * 37 + 19) & 15)) * sc;
        var cy2 = baseY - ((j * 23) % 18) * sc;
        ctx.moveTo(cx2 - puffR2, cy2);
        ctx.arc(cx2, cy2, puffR2, Math.PI, 0, false);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawBirds(ctx, W, H, sc) {
      ctx.save();
      ctx.strokeStyle = '#1f251b';
      ctx.fillStyle = '#f8f7ef';
      ctx.lineWidth = 1.3;
      for (var i = 0; i < this.birds.length; i++) {
        var b = this.birds[i];
        var bx = ((b.x * W + this.time * (12 + i * 2)) % (W + 80)) - 40;
        var by = b.y * H + Math.sin(this.time * 2.2 + b.phase) * 5;
        var flap = Math.sin(this.time * 6.5 + b.phase) * 3.5 * sc * b.s;
        var span = 10 * sc * b.s;

        ctx.beginPath();
        ctx.moveTo(bx - span, by - flap);
        ctx.quadraticCurveTo(bx - span * 0.35, by - 5 * sc, bx, by);
        ctx.quadraticCurveTo(bx + span * 0.35, by - 5 * sc, bx + span, by - flap);
        ctx.quadraticCurveTo(bx + span * 0.3, by + 2 * sc, bx, by + 3 * sc);
        ctx.quadraticCurveTo(bx - span * 0.3, by + 2 * sc, bx - span, by - flap);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawMountains(ctx, W, horizonY, groundY, sc) {
      ctx.save();
      // Distant misty mountain range (sage)
      ctx.fillStyle = '#c2c7b1';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      var peaksFar = [
        [0.00, 0.22], [0.08, 0.66], [0.16, 0.38], [0.25, 0.86],
        [0.35, 0.42], [0.44, 0.94], [0.55, 0.48], [0.64, 0.88],
        [0.75, 0.36], [0.85, 0.78], [0.94, 0.44], [1.00, 0.62]
      ];
      for (var i = 0; i < peaksFar.length; i++) {
        ctx.lineTo(peaksFar[i][0] * W, horizonY + 18 * sc - peaksFar[i][1] * 74 * sc);
      }
      ctx.lineTo(W, groundY);
      ctx.closePath();
      ctx.fill();

      // Mid mountain range (olive-sage with sunlit & shaded slopes)
      ctx.fillStyle = '#a4ac90';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      var peaksMid = [
        [0.00, 0.35], [0.06, 0.56], [0.14, 0.26], [0.22, 0.72],
        [0.31, 0.30], [0.42, 0.78], [0.52, 0.36], [0.63, 0.82],
        [0.72, 0.28], [0.82, 0.68], [0.91, 0.32], [1.00, 0.54]
      ];
      for (var j = 0; j < peaksMid.length; j++) {
        ctx.lineTo(peaksMid[j][0] * W, horizonY + 28 * sc - peaksMid[j][1] * 60 * sc);
      }
      ctx.lineTo(W, groundY);
      ctx.closePath();
      ctx.fill();

      // Crisp mountain ridge accent line
      ctx.strokeStyle = 'rgba(66, 76, 52, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    _updateAndDrawFleet(ctx, W, horizonY, dt, sc, isPortrait) {
      for (var i = 0; i < this.aircraft.length; i++) {
        var ac = this.aircraft[i];
        ac.x += ac.speed * dt;
        if (ac.speed > 0 && ac.x > 1.18) ac.x = -0.18;
        if (ac.speed < 0 && ac.x < -0.18) ac.x = 1.18;

        var px = ac.x * W;
        var py = ac.y * horizonY + Math.sin(this.time * 1.4 + i * 1.7) * 4 * sc;
        var unitScale = sc * ac.scale * (isPortrait ? 0.82 : 1.0);

        if (ac.type === 'airship') {
          this._drawCommandAirship(ctx, px, py, unitScale);
        } else if (ac.type === 'awacs') {
          this._drawAwacsCruiser(ctx, px, py, unitScale);
        } else if (ac.type === 'stealth') {
          this._drawStealthJet(ctx, px, py, unitScale, ac.dir);
        } else {
          this._drawReconDrone(ctx, px, py, unitScale, ac.dir);
        }
      }
    }

    // Iconic olive-khaki stratospheric radar airship (echoing Reference Image 3 upper-right!)
    _drawCommandAirship(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);

      var ink = '#1a2016';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;

      // Upper tail fin
      ctx.fillStyle = '#8b9365';
      ctx.beginPath();
      ctx.moveTo(64, -22);
      ctx.lineTo(108, -42);
      ctx.lineTo(104, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main envelope body
      ctx.beginPath();
      ctx.ellipse(0, 0, 108, 42, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9ea678';
      ctx.fill();

      // Three crisp cel-shaded horizontal tone bands clipped inside envelope
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#eff0df';
      ctx.fillRect(-115, -45, 230, 34);
      ctx.fillStyle = '#c8cea9';
      ctx.fillRect(-115, -11, 230, 22);
      ctx.fillStyle = '#878f60';
      ctx.fillRect(-115, 11, 230, 36);
      // Nose cap plating
      ctx.fillStyle = '#92996d';
      ctx.fillRect(-115, -45, 26, 90);
      // Vertical rigging straps
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      var straps = [-46, -34, 24, 34];
      for (var i = 0; i < straps.length; i++) {
        ctx.beginPath();
        ctx.moveTo(straps[i], -45);
        ctx.lineTo(straps[i], 45);
        ctx.stroke();
      }
      // Horizontal seam lines
      ctx.beginPath();
      ctx.moveTo(-110, -11); ctx.lineTo(110, -11);
      ctx.moveTo(-110, 11); ctx.lineTo(110, 11);
      ctx.stroke();
      ctx.restore();

      // Bold envelope outer outline
      ctx.beginPath();
      ctx.ellipse(0, 0, 108, 42, 0, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Underslung armored command gondola
      ctx.fillStyle = '#7e8658';
      ctx.beginPath();
      ctx.moveTo(-36, 42);
      ctx.lineTo(24, 42);
      ctx.lineTo(20, 62);
      ctx.lineTo(-28, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing amber bridge windows inside gondola
      ctx.fillStyle = '#ffd26a';
      ctx.fillRect(-24, 47, 12, 7);
      ctx.fillRect(-8, 47, 10, 7);
      ctx.strokeRect(-24, 47, 12, 7);
      ctx.strokeRect(-8, 47, 10, 7);

      // Rear thruster pod + spinning propeller blur
      ctx.fillStyle = '#9aa276';
      ctx.beginPath();
      ctx.ellipse(54, 54, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Struts connecting pod
      ctx.beginPath();
      ctx.moveTo(28, 40); ctx.lineTo(42, 48);
      ctx.moveTo(56, 36); ctx.lineTo(56, 44);
      ctx.stroke();

      // Rotating propeller streak
      var propH = 12 + Math.sin(this.time * 36) * 5;
      ctx.strokeStyle = '#252c20';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(78, 54 - propH);
      ctx.lineTo(78, 54 + propH);
      ctx.stroke();

      ctx.restore();
    }

    // Heavy Airborne Command / AWACS Radar Carrier (echoing Reference Image 3 upper-left!)
    _drawAwacsCruiser(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      var ink = '#1a2016';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;

      // Armored bridge island tower
      ctx.fillStyle = '#858e5e';
      ctx.beginPath();
      ctx.moveTo(-78, -6);
      ctx.lineTo(-68, -44);
      ctx.lineTo(-34, -44);
      ctx.lineTo(-30, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rotating AWACS radar dome atop island
      var rotW = 14 + Math.abs(Math.cos(this.time * 2.8)) * 12;
      ctx.fillStyle = '#d8dcc0';
      ctx.beginPath();
      ctx.ellipse(-52, -52, rotW, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-52, -44);
      ctx.lineTo(-52, -47);
      ctx.stroke();

      // Command deck windows (warm backlit amber)
      ctx.fillStyle = '#ffd26a';
      ctx.fillRect(-62, -34, 22, 6);
      ctx.strokeRect(-62, -34, 22, 6);

      // Swept armored air-carrier fuselage hull
      ctx.fillStyle = '#a4ac7d';
      ctx.beginPath();
      ctx.moveTo(-98, -6);
      ctx.lineTo(94, -6);
      ctx.quadraticCurveTo(84, 18, 42, 22);
      ctx.lineTo(-76, 22);
      ctx.lineTo(-98, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper flight deck highlight strip
      ctx.fillStyle = '#d7dabf';
      ctx.fillRect(-94, -6, 184, 6);
      ctx.strokeRect(-94, -6, 184, 6);

      // Side armor pod
      drawRoundRect(ctx, -22, -10, 44, 10, 4);
      ctx.fillStyle = '#7c8556';
      ctx.fill();
      ctx.stroke();

      // Twin VTOL rotor nacelles with spinning blades
      var nacelles = [-56, 28];
      for (var n = 0; n < nacelles.length; n++) {
        var nx = nacelles[n];
        ctx.fillStyle = '#8b9364';
        drawRoundRect(ctx, nx - 12, 4, 24, 28, 7);
        ctx.fill();
        ctx.stroke();

        // Spinning horizontal rotor disk
        var rw = 26 + Math.sin(this.time * 28 + n) * 5;
        ctx.strokeStyle = '#1b2217';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(nx - rw, 35);
        ctx.lineTo(nx + rw, 35);
        ctx.stroke();
        ctx.lineWidth = 2.0;
      }

      ctx.restore();
    }

    // Crisp Ink-Outlined Stealth / Tactical Fighter Jet
    _drawStealthJet(ctx, x, y, sc, dir) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir * sc, sc);

      // Contrail wisp behind jet
      ctx.strokeStyle = 'rgba(246, 245, 232, 0.55)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(-28, 1);
      ctx.lineTo(-96, 1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Jet silhouette (bold dark outline + olive-slate military fuselage)
      ctx.fillStyle = '#4e5942';
      ctx.strokeStyle = '#181e14';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(28, 1);
      ctx.lineTo(10, -4);
      ctx.lineTo(-4, -12);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-24, -11);
      ctx.lineTo(-28, -2);
      ctx.lineTo(-26, 4);
      ctx.lineTo(-6, 5);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden-tinted stealth canopy
      ctx.fillStyle = '#f2c15a';
      ctx.beginPath();
      ctx.ellipse(9, -3, 6.5, 2.6, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Afterburner amber ember
      ctx.fillStyle = '#ffaa2e';
      ctx.beginPath();
      ctx.ellipse(-30, 1, 4 + Math.sin(this.time * 24) * 1.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // High-Altitude Joined-Wing Recon Drone (WZ-7 inspired silhouette)
    _drawReconDrone(ctx, x, y, sc, dir) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir * sc, sc);

      ctx.strokeStyle = 'rgba(240, 244, 232, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-68, 0);
      ctx.stroke();

      ctx.fillStyle = '#6c7758';
      ctx.strokeStyle = '#181e14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(6, -3);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-16, -2);
      ctx.lineTo(-22, -7);
      ctx.lineTo(-22, 3);
      ctx.lineTo(8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Optical sensor pod under nose
      ctx.fillStyle = '#4de8a8';
      ctx.beginPath();
      ctx.arc(10, 3.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _drawForegroundRidge(ctx, W, groundY, sc, isPortrait) {
      ctx.save();
      // Dark olive-charcoal silhouette ridge (directly from Reference Image 3!)
      ctx.fillStyle = '#2b311e';
      ctx.beginPath();
      ctx.moveTo(0, groundY + 18 * sc);
      var ridgePts = [
        [0.00, 14], [0.12, 24], [0.24, 12], [0.36, 32],
        [0.48, 16], [0.60, 28], [0.74, 14], [0.88, 22], [1.00, 16]
      ];
      for (var i = 0; i < ridgePts.length; i++) {
        ctx.lineTo(ridgePts[i][0] * W, groundY - ridgePts[i][1] * sc);
      }
      ctx.lineTo(W, groundY + 24 * sc);
      ctx.closePath();
      ctx.fill();

      // Hand-drawn tree silhouettes perched along ridge
      var treePositions = [0.22, 0.39, 0.49, 0.56, 0.72, 0.76];
      ctx.fillStyle = '#222818';
      for (var t = 0; t < treePositions.length; t++) {
        var tx = treePositions[t] * W;
        var ty = groundY - (18 + (t % 3) * 6) * sc;
        var tr = (8 + (t % 2) * 4) * sc;
        ctx.fillRect(tx - 1.5 * sc, ty, 3 * sc, 12 * sc);
        ctx.beginPath();
        ctx.arc(tx, ty - 2 * sc, tr, 0, Math.PI * 2);
        ctx.arc(tx - tr * 0.65, ty + 2 * sc, tr * 0.7, 0, Math.PI * 2);
        ctx.arc(tx + tr * 0.65, ty + 2 * sc, tr * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mobile Tracked SAM / Radar Launcher Vehicle on the right-mid ridge (echoing Reference Image 3 tank!)
      var vx = isPortrait ? W * 0.62 : W * 0.65;
      var vy = groundY + 4 * sc;
      this._drawSamVehicle(ctx, vx, vy, sc * 0.92);
      ctx.restore();
    }

    _drawSamVehicle(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      var ink = '#151b12';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;

      // Tracked undercarriage
      drawRoundRect(ctx, -28, -2, 56, 13, 6);
      ctx.fillStyle = '#22281a';
      ctx.fill();
      ctx.stroke();

      // Road wheels
      ctx.fillStyle = '#626b48';
      for (var w = -20; w <= 20; w += 10) {
        ctx.beginPath();
        ctx.arc(w, 5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Armored hull
      ctx.fillStyle = '#6f784d';
      ctx.beginPath();
      ctx.moveTo(-26, -2);
      ctx.lineTo(-20, -12);
      ctx.lineTo(22, -12);
      ctx.lineTo(26, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Turret + angled SAM canister rail
      ctx.fillStyle = '#858e5e';
      drawRoundRect(ctx, -12, -22, 24, 11, 3);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(-2, -19);
      ctx.rotate(-0.34);
      ctx.fillStyle = '#9aa371';
      ctx.fillRect(-16, -5, 34, 6);
      ctx.strokeRect(-16, -5, 34, 6);
      ctx.restore();

      ctx.restore();
    }

    _drawAirbaseGround(ctx, W, H, groundY, sc) {
      ctx.save();
      var gGrad = ctx.createLinearGradient(0, groundY, 0, H);
      gGrad.addColorStop(0, '#626a3f');
      gGrad.addColorStop(0.55, '#515834');
      gGrad.addColorStop(1, '#3b4226');
      ctx.fillStyle = gGrad;
      ctx.fillRect(0, groundY, W, H - groundY);

      // Subtle runway perspective apron strip
      ctx.fillStyle = 'rgba(34, 40, 26, 0.28)';
      ctx.fillRect(0, groundY + 26 * sc, W, 16 * sc);
      ctx.strokeStyle = 'rgba(222, 218, 188, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18 * sc, 14 * sc]);
      ctx.beginPath();
      ctx.moveTo(0, groundY + 34 * sc);
      ctx.lineTo(W, groundY + 34 * sc);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Left Armored Coastal Command Bunker (directly echoing Reference Image 3!)
    _drawCommandBunker(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      var ink = '#192014';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;

      // Ground cast shadow
      ctx.fillStyle = 'rgba(20, 26, 15, 0.34)';
      ctx.fillRect(-74, 0, 148, 12);

      // Main armored lower block
      ctx.fillStyle = '#8b9362';
      ctx.fillRect(-66, -78, 132, 78);
      ctx.strokeRect(-66, -78, 132, 78);

      // Side shaded return wall
      ctx.fillStyle = '#6c7448';
      ctx.fillRect(-66, -78, 28, 78);
      ctx.strokeRect(-66, -78, 28, 78);

      // Beveled cornice slab
      ctx.fillStyle = '#a2aa78';
      ctx.beginPath();
      ctx.moveTo(-70, -78);
      ctx.lineTo(-62, -88);
      ctx.lineTo(62, -88);
      ctx.lineTo(70, -78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Three tall arched blast bays on front face
      for (var i = 0; i < 3; i++) {
        var ax = -26 + i * 28;
        drawRoundRect(ctx, ax, -64, 18, 56, 8);
        ctx.fillStyle = '#5f6740';
        ctx.fill();
        ctx.stroke();
      }

      // Blast door on left face
      ctx.fillStyle = '#333b23';
      ctx.fillRect(-60, -56, 18, 56);
      ctx.strokeRect(-60, -56, 18, 56);

      // Upper armored command cupola
      ctx.fillStyle = '#7e8656';
      ctx.fillRect(-34, -120, 74, 32);
      ctx.strokeRect(-34, -120, 74, 32);

      ctx.fillStyle = '#9aa270';
      ctx.beginPath();
      ctx.moveTo(-34, -120);
      ctx.lineTo(-26, -132);
      ctx.lineTo(32, -132);
      ctx.lineTo(40, -120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Warm backlit command observation slits
      var blink = 0.72 + 0.28 * Math.sin(this.time * 3.1);
      ctx.fillStyle = 'rgba(255, 206, 94, ' + blink.toFixed(2) + ')';
      ctx.fillRect(-24, -112, 22, 9);
      ctx.fillRect(6, -112, 24, 9);
      ctx.strokeRect(-24, -112, 22, 9);
      ctx.strokeRect(6, -112, 24, 9);

      // Three circular exhaust vents below slits
      for (var v = 0; v < 3; v++) {
        ctx.fillStyle = '#4c5434';
        ctx.beginPath();
        ctx.arc(-8 + v * 14, -96, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // Tall Open-Truss Lattice Radar Watchtower with Rotating Dish & Emerald Pulse!
    _drawRadarWatchtower(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      var ink = '#192014';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;

      // Ground cast shadow
      ctx.fillStyle = 'rgba(20, 26, 15, 0.32)';
      ctx.fillRect(-28, 0, 56, 8);

      // Outer steel truss legs
      ctx.strokeStyle = '#6d754a';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-22, 0); ctx.lineTo(-14, -112);
      ctx.moveTo(22, 0); ctx.lineTo(14, -112);
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-24, 0); ctx.lineTo(-16, -112);
      ctx.moveTo(-20, 0); ctx.lineTo(-12, -112);
      ctx.moveTo(24, 0); ctx.lineTo(16, -112);
      ctx.moveTo(20, 0); ctx.lineTo(12, -112);
      ctx.stroke();

      // Cross-bracing lattice rungs
      var levels = 5;
      for (var i = 0; i < levels; i++) {
        var y0 = -(i * 22);
        var y1 = -((i + 1) * 22);
        var w0 = 21 - i * 1.6;
        var w1 = 21 - (i + 1) * 1.6;
        ctx.beginPath();
        ctx.moveTo(-w0, y0); ctx.lineTo(w1, y1);
        ctx.moveTo(w0, y0); ctx.lineTo(-w1, y1);
        ctx.moveTo(-w1, y1); ctx.lineTo(w1, y1);
        ctx.stroke();
      }

      // Elevated watch cab platform
      ctx.fillStyle = '#8d9666';
      ctx.fillRect(-26, -118, 52, 7);
      ctx.strokeRect(-26, -118, 52, 7);

      ctx.fillStyle = '#7b8356';
      ctx.fillRect(-20, -142, 40, 24);
      ctx.strokeRect(-20, -142, 40, 24);

      // Warm amber radar operator window
      ctx.fillStyle = '#ffcb62';
      ctx.fillRect(-14, -137, 28, 10);
      ctx.strokeRect(-14, -137, 28, 10);

      // Sloped armored cab roof
      ctx.fillStyle = '#a3ab7a';
      ctx.beginPath();
      ctx.moveTo(-27, -142);
      ctx.lineTo(-18, -152);
      ctx.lineTo(18, -152);
      ctx.lineTo(27, -142);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Animated Rotating Parabolic Radar Dish on Roof!
      var sweep = this.time * 2.1;
      var dishW = Math.cos(sweep) * 20;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -152);
      ctx.lineTo(0, -166);
      ctx.stroke();

      // Parabolic dish arc
      ctx.fillStyle = '#ced4b4';
      ctx.beginPath();
      ctx.ellipse(0, -172, Math.max(4, Math.abs(dishW)), 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing emerald radar sweep wave pulses emanating from dish
      var wavePhase = (this.time * 0.7) % 1;
      var pulseR = 16 + wavePhase * 52;
      var pulseA = (1 - wavePhase) * 0.65;
      ctx.strokeStyle = 'rgba(53, 224, 161, ' + pulseA.toFixed(2) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -172, pulseR, -Math.PI * 0.26, Math.PI * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -172, pulseR * 0.68, -Math.PI * 0.26, Math.PI * 0.16);
      ctx.stroke();

      // Red aviation beacon light blinking at mast tip
      var beaconOn = Math.sin(this.time * 5.2) > 0;
      ctx.fillStyle = beaconOn ? '#ff4a56' : '#6c2228';
      ctx.beginPath();
      ctx.arc(0, -186, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Right Corrugated Quonset Aircraft Hangar (directly echoing Reference Image 3!)
    _drawQuonsetHangar(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      var ink = '#192014';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;

      // Ground cast shadow
      ctx.fillStyle = 'rgba(20, 26, 15, 0.34)';
      ctx.fillRect(-76, 0, 152, 10);

      // Curved Quonset main shell
      ctx.fillStyle = '#9aa272';
      ctx.beginPath();
      ctx.moveTo(-68, 0);
      ctx.lineTo(-68, -40);
      ctx.quadraticCurveTo(-68, -86, -24, -86);
      ctx.lineTo(38, -86);
      ctx.quadraticCurveTo(68, -86, 68, -40);
      ctx.lineTo(68, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side corrugated ribs
      ctx.strokeStyle = 'rgba(26, 33, 21, 0.55)';
      ctx.lineWidth = 1.4;
      for (var r = -12; r <= 54; r += 16) {
        ctx.beginPath();
        ctx.moveTo(r, -85);
        ctx.quadraticCurveTo(r + 14, -46, r + 14, 0);
        ctx.stroke();
      }

      // Front gable facade
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.fillStyle = '#848c5e';
      ctx.beginPath();
      ctx.moveTo(-68, 0);
      ctx.lineTo(-68, -40);
      ctx.quadraticCurveTo(-68, -84, -36, -84);
      ctx.quadraticCurveTo(-4, -84, -4, -40);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dark hangar opening bay
      ctx.fillStyle = '#242b1b';
      ctx.fillRect(-58, -48, 44, 48);
      ctx.strokeRect(-58, -48, 44, 48);

      // Subtle warm amber hangar interior ceiling lamp + aircraft nose silhouette inside
      ctx.fillStyle = 'rgba(255, 206, 98, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-42, -46);
      ctx.lineTo(-30, -46);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-54, 0);
      ctx.closePath();
      ctx.fill();

      // Rooftop ventilation chimney & small dome
      ctx.fillStyle = '#757d52';
      ctx.beginPath();
      ctx.arc(-2, -92, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  // ============================================================================
  // 2. GLOWING EMERALD INSET RADAR SCOPE (Title Screen Hardware Emblem)
  //    Inspired by Reference Images 1 & 2's emerald CRT phosphor radar screen!
  // ============================================================================
  class MiniRadarScopeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.angle = 0;
      this.blips = [
        { ang: 0.72, dist: 0.56, hostile: true },
        { ang: 2.35, dist: 0.68, hostile: false },
        { ang: 4.18, dist: 0.44, hostile: true },
        { ang: 5.42, dist: 0.75, hostile: false }
      ];
      this.resize();
    }

    resize() {
      if (!this.canvas) return;
      var rect = this.canvas.getBoundingClientRect();
      var sz = Math.max(56, Math.floor(rect.width || 88));
      this.size = sz;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(sz * this.dpr);
      this.canvas.height = Math.floor(sz * this.dpr);
    }

    render(dt) {
      if (!this.ctx || !this.canvas) return;
      if (this.canvas.offsetParent === null) return;

      this.angle = (this.angle + (dt || 0.016) * 2.15) % (Math.PI * 2);
      var ctx = this.ctx;
      var sz = this.size || 88;
      var cx = sz * 0.5;
      var cy = sz * 0.5;
      var r = sz * 0.44;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Deep emerald phosphor CRT well
      var bg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.15);
      bg.addColorStop(0, '#0f3f2d');
      bg.addColorStop(0.65, '#072219');
      bg.addColorStop(1, '#04120d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, sz, sz);

      // Concentric range rings & crosshairs
      ctx.strokeStyle = 'rgba(56, 232, 168, 0.34)';
      ctx.lineWidth = 1;
      for (var i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (r * i) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();

      // Mountain shadow wedge sector
      ctx.fillStyle = 'rgba(4, 14, 10, 0.72)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, -0.58, -0.14);
      ctx.closePath();
      ctx.fill();

      // Decaying emerald sweep wedge
      var slices = 8;
      for (var s = 0; s < slices; s++) {
        var a0 = this.angle - (0.75 * (s + 1)) / slices;
        var a1 = this.angle - (0.75 * s) / slices;
        var alpha = (0.38 * (slices - s)) / slices;
        ctx.fillStyle = 'rgba(53, 235, 165, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // Leading bright phosphor sweep needle
      ctx.strokeStyle = '#9dffda';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(this.angle) * r, cy + Math.sin(this.angle) * r);
      ctx.stroke();

      // Glowing blips triggered as sweep passes
      for (var b = 0; b < this.blips.length; b++) {
        var bl = this.blips[b];
        var diff = (this.angle - bl.ang + Math.PI * 2) % (Math.PI * 2);
        var fade = clamp(1 - diff / 3.8, 0.15, 1.0);
        var bx = cx + Math.cos(bl.ang) * r * bl.dist;
        var by = cy + Math.sin(bl.ang) * r * bl.dist;
        ctx.fillStyle = bl.hostile
          ? 'rgba(255, 186, 66, ' + fade.toFixed(2) + ')'
          : 'rgba(98, 248, 188, ' + fade.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center phosphor dot
      ctx.fillStyle = '#b4ffe2';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // ============================================================================
  // 3. WARM AMBER BACKLIT ANALOG CIRCULAR DIAL GAUGE RENDERER
  //    Inspired directly by Reference Image 2's underground bunker console dials!
  //    Supports both large desktop gauges (88px) and compact mobile gauges (46px).
  // ============================================================================
  class AnalogDialRenderer {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.opts = opts || {};
      this.label = this.opts.label || 'AP';
      this.minVal = typeof this.opts.min === 'number' ? this.opts.min : 0;
      this.maxVal = typeof this.opts.max === 'number' ? this.opts.max : 10;
      this.dangerHigh = !!this.opts.dangerHigh; // red arc at right (ELINT) vs amber-low at left (AP)
      this.displayVal = typeof this.opts.initial === 'number' ? this.opts.initial : this.minVal;
      this.targetVal = this.displayVal;
      this.alertMode = false;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.size = 86;
      this.resize();
    }

    resize() {
      if (!this.canvas) return;
      var rect = this.canvas.getBoundingClientRect();
      var sz = Math.floor(rect.width || this.opts.defaultSize || 84);
      if (sz < 24) sz = this.opts.defaultSize || 84;
      this.size = sz;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(sz * this.dpr);
      this.canvas.height = Math.floor(sz * this.dpr * (this.opts.halfFace ? 0.66 : 1));
    }

    setValue(val, alertMode) {
      this.targetVal = clamp(val, this.minVal, this.maxVal);
      this.alertMode = !!alertMode;
    }

    render(dt) {
      if (!this.ctx || !this.canvas) return;
      if (this.canvas.offsetParent === null) return;

      var rect = this.canvas.getBoundingClientRect();
      if (rect.width > 24 && Math.abs(Math.floor(rect.width) - this.size) >= 3) {
        this.resize();
      }

      // Smooth physical needle inertia
      var alpha = clamp((dt || 0.016) * 9.5, 0.05, 0.45);
      this.displayVal += (this.targetVal - this.displayVal) * alpha;
      if (this.opts.halfFace) {
        this._renderHalfFace();
        return;
      }

      var ctx = this.ctx;
      var sz = this.size;
      var cx = sz * 0.5;
      var cy = sz * 0.5;
      var outerR = sz * 0.47;
      var faceR = sz * 0.39;
      var compact = sz < 62;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, sz, sz);

      // 1. Dark Gunmetal Chamfered Outer Bezel
      var bezelGrad = ctx.createLinearGradient(0, 0, sz, sz);
      bezelGrad.addColorStop(0, '#3a4a52');
      bezelGrad.addColorStop(0.5, '#192328');
      bezelGrad.addColorStop(1, '#090e11');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      ctx.strokeStyle = '#070b0d';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Recessed metallic inner lip
      ctx.beginPath();
      ctx.arc(cx, cy, faceR + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0c1012';
      ctx.fill();

      // 2. Warm Amber Backlit Instrument Dial Face (Image 2 signature!)
      var faceGrad = ctx.createRadialGradient(cx, cy - faceR * 0.15, faceR * 0.1, cx, cy, faceR);
      if (this.alertMode) {
        faceGrad.addColorStop(0, '#ffd490');
        faceGrad.addColorStop(0.55, '#e86832');
        faceGrad.addColorStop(1, '#6e1c14');
      } else {
        faceGrad.addColorStop(0, '#ffe28a');
        faceGrad.addColorStop(0.58, '#dfa030');
        faceGrad.addColorStop(1, '#7a470e');
      }
      ctx.beginPath();
      ctx.arc(cx, cy, faceR, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Sweep arc range: 135 deg (bottom-left) to 405 deg (bottom-right) -> 270 deg span
      var startAng = Math.PI * 0.75;
      var sweepSpan = Math.PI * 1.5;

      // Danger / Accent Zone Arc on Dial Face
      ctx.lineWidth = compact ? 2.4 : 3.4;
      if (this.dangerHigh) {
        ctx.strokeStyle = 'rgba(185, 24, 24, 0.85)';
        ctx.beginPath();
        ctx.arc(cx, cy, faceR * 0.80, startAng + sweepSpan * 0.68, startAng + sweepSpan);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(18, 128, 86, 0.75)';
        ctx.beginPath();
        ctx.arc(cx, cy, faceR * 0.80, startAng + sweepSpan * 0.4, startAng + sweepSpan);
        ctx.stroke();
      }

      // 3. Crisp Radial Tick Marks
      var majorCount = compact ? 5 : 10;
      for (var i = 0; i <= majorCount; i++) {
        var frac = i / majorCount;
        var ang = startAng + frac * sweepSpan;
        var isMajor = compact ? true : (i % 2 === 0);
        var rIn = faceR * (isMajor ? 0.68 : 0.76);
        var rOut = faceR * 0.90;
        ctx.strokeStyle = '#1d1407';
        ctx.lineWidth = isMajor ? (compact ? 1.3 : 1.7) : 1.0;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
        ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        ctx.stroke();
      }

      // 4. Engraved Dial Label
      ctx.fillStyle = '#201406';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (compact ? '8.5px' : '11px') + ' Consolas, "Microsoft YaHei", monospace';
      ctx.fillText(this.label, cx, cy + faceR * 0.44);

      // 5. Real Moving Physical Needle + Cast Shadow
      var norm = clamp((this.displayVal - this.minVal) / Math.max(0.001, this.maxVal - this.minVal), 0, 1);
      var needleAng = startAng + norm * sweepSpan;
      var needleLen = faceR * 0.78;
      var tailLen = faceR * 0.22;

      // Shadow under needle
      ctx.save();
      ctx.translate(cx + 1.2, cy + 1.6);
      ctx.rotate(needleAng);
      ctx.strokeStyle = 'rgba(30, 16, 4, 0.42)';
      ctx.lineWidth = compact ? 2.0 : 2.6;
      ctx.beginPath();
      ctx.moveTo(-tailLen, 0);
      ctx.lineTo(needleLen, 0);
      ctx.stroke();
      ctx.restore();

      // Physical dark-steel tapered needle
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleAng);
      ctx.fillStyle = '#181108';
      ctx.beginPath();
      ctx.moveTo(-tailLen, -1.8);
      ctx.lineTo(needleLen, -0.55);
      ctx.lineTo(needleLen, 0.55);
      ctx.lineTo(-tailLen, 1.8);
      ctx.closePath();
      ctx.fill();

      // Bright red-orange tip mark
      ctx.fillStyle = '#d92929';
      ctx.fillRect(needleLen * 0.65, -0.9, needleLen * 0.35, 1.8);
      ctx.restore();

      // Center brass pivot cap
      ctx.beginPath();
      ctx.arc(cx, cy, compact ? 3.2 : 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#2c2419';
      ctx.fill();
      ctx.strokeStyle = '#9c783e';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 6. Curved Glass Specular Reflection Arc
      ctx.beginPath();
      ctx.arc(cx, cy, faceR * 0.88, -Math.PI * 0.82, -Math.PI * 0.25);
      ctx.strokeStyle = 'rgba(255, 252, 232, 0.30)';
      ctx.lineWidth = compact ? 1.5 : 2.2;
      ctx.stroke();

      ctx.restore();
    }

    _renderHalfFace() {
      var ctx = this.ctx;
      var size = this.size;
      var height = size * 0.66;
      var x = size / 2;
      var y = height * 0.78;
      var radius = size * 0.435;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, size, height);

      var bezel = ctx.createLinearGradient(0, 0, 0, height);
      bezel.addColorStop(0, '#a19269');
      bezel.addColorStop(0.27, '#3b4233');
      bezel.addColorStop(1, '#111c17');
      ctx.beginPath();
      ctx.arc(x, y, radius + size * 0.045, Math.PI, Math.PI * 2);
      ctx.lineTo(size * 0.98, height * 0.95);
      ctx.lineTo(size * 0.02, height * 0.95);
      ctx.closePath();
      ctx.fillStyle = bezel;
      ctx.fill();
      ctx.strokeStyle = '#0e1913';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      var face = ctx.createRadialGradient(x, y, size * 0.08, x, y, radius);
      face.addColorStop(0, '#f8c66a');
      face.addColorStop(0.74, '#e5a131');
      face.addColorStop(1, '#8c541e');
      ctx.beginPath();
      ctx.arc(x, y, radius, Math.PI, Math.PI * 2);
      ctx.lineTo(size * 0.93, height * 0.885);
      ctx.lineTo(size * 0.07, height * 0.885);
      ctx.closePath();
      ctx.fillStyle = face;
      ctx.fill();
      ctx.strokeStyle = '#332715';
      ctx.stroke();

      for (var i = 0; i <= 20; i++) {
        var angle = Math.PI * (1.055 + i * 0.0445);
        var major = i % 5 === 0;
        var outer = radius * 0.90;
        var inner = radius * (major ? 0.76 : 0.82);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
        ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
        ctx.strokeStyle = '#382815';
        ctx.lineWidth = major ? 1.3 : 0.8;
        ctx.stroke();
      }

      var fraction = clamp((this.displayVal - this.minVal) / (this.maxVal - this.minVal), 0, 1);
      var needle = Math.PI * (1.055 + fraction * 0.89);
      var pivot = y - height * 0.12;
      ctx.beginPath();
      ctx.moveTo(x, pivot);
      ctx.lineTo(x + Math.cos(needle) * radius * 0.76, pivot + Math.sin(needle) * radius * 0.76);
      ctx.strokeStyle = '#282519';
      ctx.lineWidth = Math.max(1.4, size * 0.019);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, pivot, size * 0.033, 0, Math.PI * 2);
      ctx.fillStyle = '#41351a';
      ctx.fill();
      ctx.strokeStyle = '#946029';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.font = '700 ' + Math.max(8, size * 0.10) + 'px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#302717';
      ctx.fillText(this.label, x, height * 0.855);
      ctx.restore();
    }
  }

  // ============================================================================
  // 4. GLOWING AMBER 7-SEGMENT DIGITAL DISPLAY (Mission Clock / Range Readout)
  //    Inspired directly by Reference Image 1's iconic glowing amber `16:47 5`!
  // ============================================================================
  var SEG_MAP = {
    '0': [1, 1, 1, 1, 1, 1, 0],
    '1': [0, 1, 1, 0, 0, 0, 0],
    '2': [1, 1, 0, 1, 1, 0, 1],
    '3': [1, 1, 1, 1, 0, 0, 1],
    '4': [0, 1, 1, 0, 0, 1, 1],
    '5': [1, 0, 1, 1, 0, 1, 1],
    '6': [1, 0, 1, 1, 1, 1, 1],
    '7': [1, 1, 1, 0, 0, 0, 0],
    '8': [1, 1, 1, 1, 1, 1, 1],
    '9': [1, 1, 1, 1, 0, 1, 1],
    '-': [0, 0, 0, 0, 0, 0, 1]
  };

  class SevenSegClockRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.lastText = '';
      this.width = 112;
      this.height = 30;
      this.resize();
    }

    resize() {
      if (!this.canvas) return;
      var rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(48, Math.floor(rect.width || 112));
      this.height = Math.max(20, Math.floor(rect.height || 30));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.lastText = '';
    }

    render(textStr, blinkColon) {
      if (!this.ctx || !this.canvas) return;
      if (this.canvas.offsetParent === null) return;
      var key = textStr + (blinkColon ? ':1' : ':0');
      if (key === this.lastText) return;
      this.lastText = key;

      var ctx = this.ctx;
      var W = this.width;
      var H = this.height;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Deep recessed amber-LED lens well
      ctx.fillStyle = '#090704';
      ctx.fillRect(0, 0, W, H);

      var padX = W < 70 ? 3 : 6;
      var padY = H < 25 ? 3 : 4;
      var digitH = H - padY * 2;
      var digitW = Math.min(digitH * 0.54, (W - padX * 2 - (W < 70 ? 8 : 14)) / 4.35);
      var gap = Math.max(2, digitW * 0.24);
      var colonW = Math.max(4.5, digitW * 0.42);
      var totalW = digitW * 4 + gap * 3 + colonW;
      var curX = (W - totalW) * 0.5;
      var str = String(textStr || '00:00');

      for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (ch === ':') {
          var cx = curX + colonW * 0.5;
          var dotR = Math.max(1.5, digitH * 0.085);
          ctx.fillStyle = blinkColon ? '#ffbe38' : 'rgba(130, 82, 16, 0.35)';
          if (blinkColon) {
            ctx.shadowColor = 'rgba(255, 168, 30, 0.85)';
            ctx.shadowBlur = 6;
          }
          ctx.beginPath();
          ctx.arc(cx, padY + digitH * 0.30, dotR, 0, Math.PI * 2);
          ctx.arc(cx, padY + digitH * 0.70, dotR, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          curX += colonW;
        } else {
          this._drawDigit(ctx, ch, curX, padY, digitW, digitH);
          curX += digitW + gap;
        }
      }

      ctx.restore();
    }

    _drawDigit(ctx, ch, x, y, w, h) {
      var mask = SEG_MAP[ch] || SEG_MAP['0'];
      var t = Math.max(2.0, h * 0.115);
      var half = h * 0.5;
      var g = 1.0;

      var segs = [
        // 0: Top
        [x + t * 0.6, y, w - t * 1.2, t],
        // 1: Top-Right
        [x + w - t, y + t * 0.6, t, half - t * 1.0 - g],
        // 2: Bottom-Right
        [x + w - t, y + half + g, t, half - t * 1.0 - g],
        // 3: Bottom
        [x + t * 0.6, y + h - t, w - t * 1.2, t],
        // 4: Bottom-Left
        [x, y + half + g, t, half - t * 1.0 - g],
        // 5: Top-Left
        [x, y + t * 0.6, t, half - t * 1.0 - g],
        // 6: Middle
        [x + t * 0.6, y + half - t * 0.5, w - t * 1.2, t]
      ];

      for (var i = 0; i < 7; i++) {
        var s = segs[i];
        var lit = mask[i] === 1;
        drawRoundRect(ctx, s[0], s[1], Math.max(1, s[2]), Math.max(1, s[3]), t * 0.4);
        if (lit) {
          ctx.shadowColor = 'rgba(255, 162, 24, 0.85)';
          ctx.shadowBlur = 7;
          ctx.fillStyle = '#ffc742';
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          ctx.fillStyle = 'rgba(116, 72, 16, 0.18)';
          ctx.fill();
        }
      }
    }
  }

  root.drawRoundRect = drawRoundRect;
  root.TitleDioramaRenderer = TitleDioramaRenderer;
  root.MiniRadarScopeRenderer = MiniRadarScopeRenderer;
  root.AnalogDialRenderer = AnalogDialRenderer;
  root.SevenSegClockRenderer = SevenSegClockRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
