(function configureMobileRenderer(root) {
  "use strict";

  const BaseCanvasRenderer = root.BallBattle && root.BallBattle.CanvasRenderer;
  const CANVAS_2D_RENDERER = "canvas2d";
  const HP_VISUAL_CENTER_OFFSET_Y = 1.0;
  const TEAM_GLOW_STORAGE_KEY = "ballbattle.mobile.teamGlow";
  let teamGlowEnabled = true;
  try {
    teamGlowEnabled = root.localStorage.getItem(TEAM_GLOW_STORAGE_KEY) !== "false";
  } catch (_error) {
    // Keep the default when storage is unavailable.
  }

  function setMobileTeamGlowEnabled(enabled) {
    teamGlowEnabled = Boolean(enabled);
    try {
      root.localStorage.setItem(TEAM_GLOW_STORAGE_KEY, String(teamGlowEnabled));
    } catch (_error) {
      // The preference still applies for this session.
    }
  }
  if (typeof BaseCanvasRenderer !== "function") {
    throw new Error("CanvasRenderer must load before the mobile renderer adapter");
  }

  function getMobileTargetPixelSize(view = root) {
    const viewportWidth = Number.isFinite(view.innerWidth) ? view.innerWidth : 360;
    const viewportHeight = Number.isFinite(view.innerHeight) ? view.innerHeight : 640;
    const devicePixelRatio = Number.isFinite(view.devicePixelRatio)
      ? view.devicePixelRatio
      : 1;
    const cssArenaSize = Math.max(
      180,
      Math.min(viewportWidth - 24, viewportHeight - 190, 420)
    );
    const deviceMemory = view.navigator && Number(view.navigator.deviceMemory);
    const maxPixelSize = Number.isFinite(deviceMemory) && deviceMemory <= 2
      ? 540
      : 720;
    return Math.max(
      360,
      Math.min(maxPixelSize, Math.round(cssArenaSize * Math.min(2, Math.max(1, devicePixelRatio))))
    );
  }

  function shouldForceCanvas2d(view = root) {
    if (!view.location || typeof view.URLSearchParams !== "function") return false;
    return new view.URLSearchParams(view.location.search).get("renderer") ===
      CANVAS_2D_RENDERER;
  }

  function getCanvas2dUrl(view = root) {
    if (!view.location || typeof view.location.href !== "string" ||
        typeof view.URL !== "function") return null;
    const url = new view.URL(view.location.href);
    url.searchParams.set("renderer", CANVAS_2D_RENDERER);
    return url.href;
  }

  function replaceBoundCanvas(canvas) {
    if (!canvas || typeof canvas.cloneNode !== "function" || !canvas.parentNode ||
        typeof canvas.parentNode.replaceChild !== "function") return null;
    const replacement = canvas.cloneNode(false);
    canvas.parentNode.replaceChild(replacement, canvas);
    return replacement;
  }

  class MobileCanvasRenderer extends BaseCanvasRenderer {
    constructor(canvas, engine) {
      const forceCanvas2d = shouldForceCanvas2d(root);
      const options = {
        targetPixelSize: getMobileTargetPixelSize(root),
        preserveDrawingBuffer: false,
        enableGpu: !forceCanvas2d,
        showTeamGlow: true
      };
      try {
        super(canvas, engine, options);
      } catch (error) {
        if (forceCanvas2d || error.message !== "Canvas 2D rendering is unavailable") {
          throw error;
        }
        const replacement = replaceBoundCanvas(canvas);
        if (!replacement) throw error;
        super(replacement, engine, { ...options, enableGpu: false });
      }

      if (this.gpu && typeof this.canvas.addEventListener === "function") {
        this.canvas.addEventListener("webglcontextlost", () => {
          const fallbackUrl = getCanvas2dUrl(root);
          if (fallbackUrl && typeof root.location.replace === "function") {
            root.location.replace(fallbackUrl);
          }
        }, { once: true });
      }

      if (typeof root.addEventListener === "function") {
        let resizePending = false;
        root.addEventListener("resize", () => {
          if (resizePending) return;
          resizePending = true;
          const resize = () => {
            resizePending = false;
            const targetPixelSize = getMobileTargetPixelSize(root);
            if (targetPixelSize === this.targetPixelSize) return;
            this.targetPixelSize = targetPixelSize;
            this.configureCanvas();
            this.draw();
          };
          if (typeof root.requestAnimationFrame === "function") {
            root.requestAnimationFrame(resize);
          } else {
            resize();
          }
        }, { passive: true });
      }
    }

    drawTeamGlow(ball, hpDisplay) {
      if (teamGlowEnabled) super.drawTeamGlow(ball, hpDisplay);
    }

    drawHpText(text, x, y) {
      super.drawHpText(text, x, y + HP_VISUAL_CENTER_OFFSET_Y);
    }

    drawShieldHpText(value, x, y) {
      super.drawShieldHpText(value, x, y + HP_VISUAL_CENTER_OFFSET_Y);
    }

    getHpTextY(y) {
      return y;
    }
  }

  root.BallBattle.CanvasRenderer = MobileCanvasRenderer;
  root.BallBattle.createMobileBallPortraitPainter = function () {
    const canvas = root.document.createElement("canvas");
    const ctx = canvas.getContext("2d", {alpha: true});
    const engine = new root.BallBattle.BattleEngine();
    const renderer = new BaseCanvasRenderer(canvas, engine, {enableGpu: false, renderScale: 2});
    renderer.getHpTextY = y => y + HP_VISUAL_CENTER_OFFSET_Y;
    return function paintPortrait(id) {
      const ball = engine.createGame(id, "hammerHandleV2").teams[0].balls[0];
      const extent = Math.max(36, ball.radius + 8);
      const portrait = root.document.createElement("canvas");
      portrait.width = portrait.height = 144;
      const scale = portrait.width / (2 * extent);
      renderer.sourceScale = scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, portrait.width, portrait.height);
      ctx.setTransform(scale, 0, 0, scale, (extent - ball.x) * scale, (extent - ball.y) * scale);
      renderer.drawBallAt(ball);
      portrait.getContext("2d").drawImage(canvas, 0, 0, 144, 144, 0, 0, 144, 144);
      return portrait;
    };
  };
  let minigameHpCache;
  root.BallBattle.drawMobileBallHp = (context, text, x, y, scale = 1) => {
    if (!minigameHpCache) minigameHpCache = root.BallBattle.createTextSpriteCache();
    root.BallBattle.drawBattleHpText(context, text, x, y + HP_VISUAL_CENTER_OFFSET_Y, minigameHpCache, scale);
  };
  root.BallBattle.getMobileTargetPixelSize = getMobileTargetPixelSize;
  root.BallBattle.getMobileTeamGlowEnabled = () => teamGlowEnabled;
  root.BallBattle.setMobileTeamGlowEnabled = setMobileTeamGlowEnabled;
})(globalThis);
