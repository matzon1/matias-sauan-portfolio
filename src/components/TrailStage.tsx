import { useEffect, useRef, type RefObject } from "react";
import {
  APEX,
  MEADOW_Y,
  TRAILHEAD_Y,
  WORLD_W,
  distanceForStopPosition,
  poseAt,
  trailCenter,
} from "../scene/geometry";
import { smoothstep } from "../scene/noise";
import { paintWorld } from "../scene/paintWorld";
import { SceneRenderer } from "../scene/renderFrame";
import type { HikerFrame } from "../scene/sprites";

interface TrailStageProps {
  positionRef: RefObject<number>;
  subscribe: (listener: () => void) => () => void;
  wide: boolean;
  reducedMotion: boolean;
}

/** Where the hiker sits in the viewport, as fractions of its size. */
const LAYOUT = {
  wide: { startX: 0.5, climbX: 0.42, startY: 0.84, climbY: 0.6, openW: 0.66, openH: 1 },
  narrow: { startX: 0.56, climbX: 0.5, startY: 0.34, climbY: 0.26, openW: 1, openH: 0.4 },
} as const;

/** Each logical pixel should cover at least this much of the screen. */
const MIN_VIEW_W = 120;
const MIN_VIEW_H = 150;
const STRIDE = 3;
const IDLE_TICK_MS = 260;
const SETTLE_MS = 160;

let renderer: SceneRenderer | null = null;
function getRenderer(): SceneRenderer {
  renderer ??= new SceneRenderer(paintWorld());
  return renderer;
}

/** Full-bleed pixel-art scene. Decorative: all content lives in the dialog. */
export function TrailStage({ positionRef, subscribe, wide, reducedMotion }: TrailStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const scene = getRenderer();
    const layout = wide ? LAYOUT.wide : LAYOUT.narrow;

    let viewW = 0;
    let viewH = 0;
    let frameRequest = 0;
    let lastDistance = -1;
    let walked = 0;
    let facing: 1 | -1 = 1;
    let lastMove = 0;
    let tick = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const deviceW = window.innerWidth * dpr;
      const deviceH = window.innerHeight * dpr;
      // Integer device pixels per logical pixel keeps every pixel the same size.
      const fit = Math.floor(Math.min(deviceW / MIN_VIEW_W, deviceH / MIN_VIEW_H));
      const scale = Math.max(2, fit, Math.ceil(deviceW / (WORLD_W - 40)));
      viewW = Math.ceil(deviceW / scale);
      viewH = Math.ceil(deviceH / scale);
      canvas.width = viewW;
      canvas.height = viewH;
      canvas.style.width = `${(viewW * scale) / dpr}px`;
      canvas.style.height = `${(viewH * scale) / dpr}px`;
      ctx.imageSmoothingEnabled = false;
      draw();
    };

    const draw = () => {
      frameRequest = 0;
      const position = positionRef.current ?? 0;
      const distance = distanceForStopPosition(position);
      const pose = poseAt(distance);
      const now = performance.now();

      if (lastDistance >= 0 && distance !== lastDistance) {
        const delta = distance - lastDistance;
        walked += Math.abs(delta);
        facing = delta > 0 ? pose.heading : pose.heading === 1 ? -1 : 1;
        lastMove = now;
      }
      lastDistance = distance;

      const moving = now - lastMove < SETTLE_MS;
      const step = Math.floor(walked / STRIDE) % 4;
      const frame: HikerFrame = moving
        ? step % 2 === 0
          ? "stride"
          : "pass"
        : !reducedMotion && tick % 14 === 13
          ? "blink"
          : "stand";

      const settle = smoothstep(0, 1, position);
      const anchorX = layout.startX + (layout.climbX - layout.startX) * settle;
      const anchorY = layout.startY + (layout.climbY - layout.startY) * settle;
      const startCamY = Math.round(TRAILHEAD_Y - viewH * layout.startY);
      const camX = Math.max(0, Math.min(WORLD_W - viewW, Math.round(trailCenter(pose.y) - viewW * anchorX)));
      const camY = Math.round(pose.y - viewH * anchorY);

      scene.draw(ctx, {
        viewW,
        viewH,
        camX,
        camY,
        daylight: smoothstep(TRAILHEAD_Y, APEX.y, pose.y),
        horizonStart: MEADOW_Y - startCamY,
        openW: layout.openW,
        openH: layout.openH,
        hiker: { x: pose.x, y: pose.y, facing, frame, lift: moving && frame === "pass" ? 1 : 0 },
        flagFrame: reducedMotion ? 0 : ((tick % 2) as 0 | 1),
      });

      if (moving) schedule(SETTLE_MS);
    };

    let settleTimer = 0;
    const schedule = (delay = 0) => {
      if (delay > 0) {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => request(), delay);
        return;
      }
      request();
    };
    const request = () => {
      if (!frameRequest) frameRequest = requestAnimationFrame(draw);
    };

    resize();
    const unsubscribe = subscribe(request);
    window.addEventListener("resize", resize);

    let idle = 0;
    if (!reducedMotion) {
      idle = window.setInterval(() => {
        if (document.hidden) return;
        tick++;
        request();
      }, IDLE_TICK_MS);
    }

    return () => {
      unsubscribe();
      window.removeEventListener("resize", resize);
      window.clearInterval(idle);
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(frameRequest);
    };
  }, [positionRef, subscribe, wide, reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#7c94b2]" aria-hidden="true">
      <canvas ref={canvasRef} className="block [image-rendering:pixelated]" />
    </div>
  );
}
