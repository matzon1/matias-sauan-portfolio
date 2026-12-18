import { useEffect, useRef, type RefObject } from "react";
import {
  APEX,
  DWELL,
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
import type { Costume, HikerFrame } from "../scene/sprites";

interface TrailStageProps {
  positionRef: RefObject<number>;
  subscribe: (listener: (instant: boolean) => void) => () => void;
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
/**
 * How quickly the scene catches up with the scroll position (time constant of an
 * exponential follow). Wheel notches and touch flicks arrive in jumps; easing toward
 * them each frame turns those into one continuous walk.
 */
const FOLLOW_MS = 90;
/** Close enough to the scroll position to stop animating, in stops. */
const FOLLOW_EPSILON = 0.0004;

/**
 * Stops, by index: the kangaroo onesie goes on in Australia and comes off at
 * FitManager; the red pack is picked up at the gear check and carried to the summit.
 */
const AUSTRALIA = 4;
const FITMANAGER = 5;
const GEAR_CHECK = 6;
const SUMMIT = 7;
/** Trail pixels covered by one kangaroo hop, and how high it goes. */
const HOP_LENGTH = 11;
const HOP_HEIGHT = 3;

/**
 * The outfit for a stop position. Arriving at a stop means entering its dwell,
 * where the hiker already stands on it.
 */
function costumeAt(position: number): Costume | null {
  if (position >= AUSTRALIA - DWELL && position < FITMANAGER - DWELL) return "kangaroo";
  if (position >= GEAR_CHECK - DWELL) return "packed";
  return null;
}
const PUFF_FRAME_MS = 130;
/** Fireworks and the smoke puff animate at this rate, a deliberately pixel-art cadence. */
const EFFECT_FRAME_MS = 70;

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
    let scale = 1;
    let dpr = 1;
    /** The position the scene shows, which glides toward positionRef. */
    let shown = positionRef.current ?? 0;
    /** Time of the previous animated frame, or 0 when the scene was at rest. */
    let lastFrame = 0;
    let frameRequest = 0;
    let lastDistance = -1;
    let walked = 0;
    let facing: 1 | -1 = 1;
    let lastMove = 0;
    let tick = 0;
    let costume: Costume | null = null;
    let changedAt = -Infinity;
    /** When he came to a halt on the summit, or null while he is not standing there. */
    let summitSince: number | null = null;

    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      const deviceW = window.innerWidth * dpr;
      const deviceH = window.innerHeight * dpr;
      // Integer device pixels per logical pixel keeps every pixel the same size.
      const fit = Math.floor(Math.min(deviceW / MIN_VIEW_W, deviceH / MIN_VIEW_H));
      scale = Math.max(2, fit, Math.ceil(deviceW / (WORLD_W - 40)));
      viewW = Math.ceil(deviceW / scale);
      viewH = Math.ceil(deviceH / scale);
      // One spare pixel each way: the camera moves by fractions of a pixel and
      // the canvas is shifted to match, so the view glides instead of stepping.
      canvas.width = viewW + 1;
      canvas.height = viewH + 1;
      canvas.style.width = `${((viewW + 1) * scale) / dpr}px`;
      canvas.style.height = `${((viewH + 1) * scale) / dpr}px`;
      ctx.imageSmoothingEnabled = false;
      cancelAnimationFrame(frameRequest);
      draw(performance.now());
    };

    const draw = (now: number) => {
      frameRequest = 0;
      const target = positionRef.current ?? 0;
      const gap = target - shown;
      if (reducedMotion || Math.abs(gap) < FOLLOW_EPSILON) {
        shown = target;
        lastFrame = 0;
      } else {
        // Frame-rate independent: the same glide at 60 Hz, 144 Hz or after a dropped frame.
        const dt = lastFrame ? Math.min(50, Math.max(0, now - lastFrame)) : 1000 / 60;
        shown += gap * (1 - Math.exp(-dt / FOLLOW_MS));
        lastFrame = now;
      }
      const position = shown;
      const distance = distanceForStopPosition(position);
      const pose = poseAt(distance);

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

      const outfit = costumeAt(position);
      if (outfit !== costume) {
        costume = outfit;
        changedAt = now;
      }
      const sinceChange = now - changedAt;
      const puff = reducedMotion || sinceChange >= PUFF_FRAME_MS * 2 ? null : sinceChange < PUFF_FRAME_MS ? 0 : 1;
      // Fireworks start once he has actually come to a halt on top.
      const onSummit = !moving && position >= SUMMIT - DWELL;
      if (!onSummit) summitSince = null;
      else summitSince ??= now;
      const fireworks = summitSince !== null && !reducedMotion ? now - summitSince : null;
      // The kangaroo hops along the trail instead of walking, and now and then on the spot.
      let hop = 0;
      if (costume === "kangaroo" && !reducedMotion) {
        hop = moving
          ? Math.round(HOP_HEIGHT * Math.sin((Math.PI * (walked % HOP_LENGTH)) / HOP_LENGTH))
          : tick % 5 === 0
            ? 2
            : 0;
      }

      const settle = smoothstep(0, 1, position);
      const anchorX = layout.startX + (layout.climbX - layout.startX) * settle;
      const anchorY = layout.startY + (layout.climbY - layout.startY) * settle;
      const startCamY = Math.round(TRAILHEAD_Y - viewH * layout.startY);
      const exactX = Math.max(0, Math.min(WORLD_W - viewW - 1, trailCenter(pose.y) - viewW * anchorX));
      const exactY = pose.y - viewH * anchorY;
      const camX = Math.floor(exactX);
      const camY = Math.floor(exactY);
      // Shift by the leftover fraction, snapped to whole device pixels so art pixels stay crisp.
      const shiftX = Math.round((exactX - camX) * scale) / dpr;
      const shiftY = Math.round((exactY - camY) * scale) / dpr;
      canvas.style.transform = `translate3d(${-shiftX}px, ${-shiftY}px, 0)`;

      scene.draw(ctx, {
        viewW: viewW + 1,
        viewH: viewH + 1,
        camX,
        camY,
        daylight: smoothstep(TRAILHEAD_Y, APEX.y, pose.y),
        horizonStart: MEADOW_Y - startCamY,
        openW: layout.openW,
        openH: layout.openH,
        hiker: {
          x: pose.x,
          y: pose.y,
          facing,
          frame,
          lift: costume === "kangaroo" ? hop : moving && frame === "pass" ? 1 : 0,
          costume,
          puff,
        },
        flagFrame: reducedMotion ? 0 : ((tick % 2) as 0 | 1),
        packOnGround: costume !== "packed",
        fireworks,
      });

      if (shown !== target) request();
      else if (puff !== null || fireworks !== null) schedule(EFFECT_FRAME_MS);
      else if (moving) schedule(SETTLE_MS);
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
    const unsubscribe = subscribe((instant) => {
      // A jump (deep link, reduced motion) lands at once instead of racing along the trail.
      if (instant) {
        shown = positionRef.current ?? 0;
        lastDistance = -1;
      }
      request();
    });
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
