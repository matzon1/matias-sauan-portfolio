import { css, mix, pack, type RGB } from "./color";
import { APEX, WORLD_H, WORLD_W } from "./geometry";
import { bayer, createRng, ridged, smoothstep } from "./noise";
import { MOON, SKY_KEYS, SNOW_WHITE, SUN } from "./palettes";
import { GEAR_STOP, LANDMARK_RECTS } from "./paintWorld";
import { BACKPACK, COSTUMES, FLAG_FRAMES, HIKER_FRAMES, PUFF_FRAMES, toCanvas, type Costume, type HikerFrame } from "./sprites";

export interface FrameInput {
  /** Logical viewport size. */
  viewW: number;
  viewH: number;
  camX: number;
  camY: number;
  /** 0 at the trailhead (morning) to 1 at the summit (dusk). */
  daylight: number;
  /** Screen row of the valley horizon when standing at the trailhead. */
  horizonStart: number;
  /** Fraction of the viewport not covered by the interface, from the top-left. */
  openW: number;
  openH: number;
  hiker: {
    x: number;
    y: number;
    facing: 1 | -1;
    frame: HikerFrame;
    lift: number;
    /** An outfit worn while standing at a stop, or null for hiking gear. */
    costume: Costume | null;
    /** Frame of the smoke puff that covers an outfit change, or null. */
    puff: 0 | 1 | null;
  };
  flagFrame: 0 | 1;
  /** Whether the pack still waits at the gear check. */
  packOnGround: boolean;
  /** Milliseconds since the summit celebration began, or null when there are no fireworks. */
  fireworks: number | null;
}

/** Argentina's colours, plus a warm pink so the bursts read against the dusk sky. */
const FIREWORK_COLORS: readonly [RGB, RGB][] = [
  [hexRgb("#79b0e0"), hexRgb("#fbfbf8")],
  [hexRgb("#f6b40e"), hexRgb("#fff1a8")],
  [hexRgb("#fbfbf8"), hexRgb("#79b0e0")],
  [hexRgb("#f6a6c4"), hexRgb("#f6b40e")],
];
const BURST_EVERY_MS = 620;
const BURST_LIFE_MS = 1500;
const ROCKET_MS = 360;
const SPARKS = 18;

function hexRgb(value: string): RGB {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

interface Sky {
  bands: RGB[];
  mountain: RGB;
}

const SKY_STEPS = 48;
const FAR_LENGTH = 1024;

function skyAt(t: number): Sky {
  const keys = SKY_KEYS;
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1]!.at) i++;
  const a = keys[i]!;
  const b = keys[i + 1]!;
  const k = smoothstep(a.at, b.at, t);
  return {
    bands: a.bands.map((c, j) => mix(c, b.bands[j]!, k)),
    mountain: mix(a.mountain, b.mountain, k),
  };
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: RGB): void {
  ctx.fillStyle = css(color);
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt((r + 0.5) * (r + 0.5) - dy * dy));
    ctx.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2 + 1, 1);
  }
}

/**
 * A distant range as overlapping peaks: steep, uneven flanks plus fine jitter,
 * so each peak has one lit and one shaded face.
 */
function farProfile(seed: number, maxHeight: number, steepness: number): Float32Array {
  const rng = createRng(seed);
  const profile = new Float32Array(FAR_LENGTH);
  const peaks: { x: number; h: number; left: number; right: number }[] = [];
  for (let x = -40; x < FAR_LENGTH + 40; x += 16 + rng() * 34) {
    peaks.push({
      x,
      h: maxHeight * (0.4 + rng() * 0.6),
      left: (0.55 + rng() * 0.6) * steepness,
      right: (0.7 + rng() * 0.7) * steepness,
    });
  }
  for (let x = 0; x < FAR_LENGTH; x++) {
    let h = 4;
    for (const p of peaks) {
      const d = x - p.x;
      h = Math.max(h, p.h - (d < 0 ? -d * p.left : d * p.right));
    }
    profile[x] = h + (ridged(x / 7, seed + 1, 2) - 0.3) * 1.6;
  }
  return profile;
}

/** Paints a few rows of one column with a colour that fades in through ordered dither. */
function ditherRows(ctx: CanvasRenderingContext2D, x: number, from: number, rows: number, color: RGB): void {
  ctx.fillStyle = css(color);
  for (let i = 0; i < rows; i++) {
    if (bayer(x, from + i) < (i + 1) / (rows + 1)) ctx.fillRect(x, from + i, 1, 1);
  }
}

export class SceneRenderer {
  private readonly hikers = new Map<string, HTMLCanvasElement>();
  private readonly flags = FLAG_FRAMES.map((f) => toCanvas(f));
  private readonly puffs: HTMLCanvasElement[] = [];
  private pack: HTMLCanvasElement | null = null;
  private readonly skies = new Map<string, HTMLCanvasElement>();
  private readonly far: Float32Array[];

  constructor(private readonly world: HTMLCanvasElement) {
    this.far = [farProfile(501, 58, 1), farProfile(733, 40, 1.35)];
  }

  draw(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const step = Math.round(f.daylight * SKY_STEPS);
    const sky = skyAt(step / SKY_STEPS);

    ctx.drawImage(this.skyCanvas(sky, step, f.viewW, f.viewH), 0, 0);
    this.drawSunAndMoon(ctx, f);
    this.drawFarRanges(ctx, f, sky);
    this.drawFireworks(ctx, f);
    this.drawWorld(ctx, f);
    this.drawFlag(ctx, f);
    this.drawGroundPack(ctx, f);
    this.drawHiker(ctx, f);
  }

  /** Dithered horizontal bands, cached per time-of-day step and viewport. */
  private skyCanvas(sky: Sky, step: number, w: number, h: number): HTMLCanvasElement {
    const key = `${step}:${w}x${h}`;
    const cached = this.skies.get(key);
    if (cached) return cached;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const bands = sky.bands.map(pack);
    const image = ctx.createImageData(w, h);
    const out = new Uint32Array(image.data.buffer);
    const bandH = h / bands.length;
    for (let y = 0; y < h; y++) {
      const pos = y / bandH;
      const i = Math.min(bands.length - 1, Math.floor(pos));
      const next = Math.min(bands.length - 1, i + 1);
      // The last third of each band dithers into the next one.
      const blend = smoothstep(0.62, 1, pos - i) * 0.5;
      for (let x = 0; x < w; x++) out[y * w + x] = bayer(x, y) < blend ? bands[next]! : bands[i]!;
    }
    ctx.putImageData(image, 0, 0);
    if (this.skies.size > 64) this.skies.clear();
    this.skies.set(key, canvas);
    return canvas;
  }

  private drawSunAndMoon(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const areaW = f.viewW * f.openW;
    const areaH = f.viewH * f.openH;
    const t = f.daylight;
    if (t < 0.86) {
      const k = t / 0.86;
      disc(ctx, areaW * (0.2 + 0.62 * k), areaH * (0.16 + 0.5 * k * k), 5, SUN);
    }
    if (t > 0.7) {
      const k = smoothstep(0.7, 1, t);
      disc(ctx, areaW * 0.78, areaH * (0.62 - 0.4 * k), 9, MOON);
    }
  }

  private drawFarRanges(ctx: CanvasRenderingContext2D, f: FrameInput, sky: Sky): void {
    const horizon = sky.bands[sky.bands.length - 1]!;
    const glow = sky.bands[sky.bands.length - 2]!;
    this.far.forEach((profile, layer) => {
      // The ranges sink as you climb, but stop short of the frame bottom so they stay a skyline.
      const sunk = Math.min(f.viewH * 0.78, f.horizonStart + (f.viewH * 0.78 - f.horizonStart) * f.daylight);
      const base = Math.max(f.horizonStart, sunk) + 2 + layer * 6;
      const body = mix(horizon, sky.mountain, layer === 0 ? 0.4 : 0.66);
      const lit = mix(body, glow, 0.35);
      const snowLit = mix(horizon, SNOW_WHITE, 0.72);
      const snowShade = mix(body, snowLit, 0.5);
      const hazeSteps = [mix(body, horizon, 0.4), mix(body, horizon, 0.58), mix(body, horizon, 0.76)];
      const snowLine = layer === 0 ? 40 : 30;
      const offset = Math.floor(f.camX * (0.12 + 0.12 * layer)) + layer * 300;

      for (let sx = 0; sx < f.viewW; sx++) {
        const wx = (((sx + offset) % FAR_LENGTH) + FAR_LENGTH) % FAR_LENGTH;
        const height = profile[wx]!;
        const top = Math.round(base - height);
        if (top >= f.viewH) continue;
        const rise = profile[(wx + 3) % FAR_LENGTH]! - profile[(wx + FAR_LENGTH - 3) % FAR_LENGTH]!;
        const rising = rise > 1;
        ctx.fillStyle = css(body);
        ctx.fillRect(sx, top, 1, f.viewH - top);
        // Valley haze below the range: three paler steps toward the frame bottom. Each step's edge
        // follows a low foothill contour and dithers in, so it reads as layered distance, not ruled bands.
        const floor = Math.max(top, Math.round(base));
        if (floor < f.viewH) {
          const depth = f.viewH - floor;
          const hills = (k: number) => Math.round((profile[(wx * 2 + k * 211) % FAR_LENGTH]! - 20) * 0.18);
          const edges = [floor, floor + Math.round(depth * 0.34) + hills(1), floor + Math.round(depth * 0.68) + hills(2)];
          edges.forEach((edge, step) => {
            const start = Math.max(floor, edge);
            const end = step < 2 ? Math.max(start, edges[step + 1]!) : f.viewH;
            const color = hazeSteps[step]!;
            ditherRows(ctx, sx, start, 4, color);
            if (end > start + 4) {
              ctx.fillStyle = css(color);
              ctx.fillRect(sx, start + 4, 1, end - start - 4);
            }
          });
        }
        if (rising) {
          // The sunlit flank: a band that follows the silhouette, so lit and shaded faces split on a diagonal.
          ctx.fillStyle = css(lit);
          ctx.fillRect(sx, top, 1, Math.min(height * 0.7, 6 + rise * 3));
        }
        if (height > snowLine) {
          ctx.fillStyle = css(rising ? snowLit : snowShade);
          ctx.fillRect(sx, top, 1, Math.max(1, Math.round((height - snowLine) * 0.7)));
        }
      }
    });
  }

  /** Bursts over the summit sky, behind the mountain. Each burst is seeded, so frames are repeatable. */
  private drawFireworks(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    if (f.fireworks === null) return;
    const t = f.fireworks;
    const areaW = f.viewW * f.openW;
    const areaH = Math.min(f.viewH * f.openH, f.viewH * 0.62);
    const first = Math.max(0, Math.floor((t - BURST_LIFE_MS) / BURST_EVERY_MS));
    for (let k = first; k * BURST_EVERY_MS <= t; k++) {
      const age = t - k * BURST_EVERY_MS;
      if (age > BURST_LIFE_MS) continue;
      const rng = createRng(9001 + k * 7);
      const x = Math.round(areaW * (0.1 + rng() * 0.8));
      const y = Math.round(areaH * (0.1 + rng() * 0.42));
      const [main, spark] = FIREWORK_COLORS[k % FIREWORK_COLORS.length]!;

      if (age < ROCKET_MS) {
        // The rocket climbs, trailing a few fading sparks.
        const rise = 1 - (1 - age / ROCKET_MS) ** 2;
        const ry = Math.round(y + (1 - rise) * areaH * 0.45);
        ctx.fillStyle = css(spark);
        ctx.fillRect(x, ry, 1, 2);
        ctx.fillStyle = css(main);
        for (let i = 1; i <= 3; i++) if ((age >> 5) % 2 === i % 2) ctx.fillRect(x, ry + 2 + i * 2, 1, 1);
        continue;
      }

      const e = (age - ROCKET_MS) / (BURST_LIFE_MS - ROCKET_MS);
      const radius = 2 + 19 * (1 - (1 - e) ** 3);
      const sag = Math.round(7 * e * e);
      if (e < 0.08) disc(ctx, x, y, 2, spark);
      for (let i = 0; i < SPARKS; i++) {
        // Sparks wink out one by one as the burst fades.
        if (e > 0.55 && (i * 5 + k) % 4 < (e - 0.55) * 9) continue;
        const angle = (i / SPARKS) * Math.PI * 2 + k;
        const px = Math.round(x + Math.cos(angle) * radius);
        const py = Math.round(y + Math.sin(angle) * radius * 0.9) + sag;
        ctx.fillStyle = css(e < 0.35 ? spark : main);
        ctx.fillRect(px, py, 1, 1);
        if (e < 0.7) {
          ctx.fillStyle = css(main);
          ctx.fillRect(Math.round(x + Math.cos(angle) * radius * 0.7), Math.round(y + Math.sin(angle) * radius * 0.63) + sag, 1, 1);
        }
      }
    }
  }

  private drawWorld(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const sx = Math.max(0, f.camX);
    const sy = Math.max(0, f.camY);
    const ex = Math.min(WORLD_W, f.camX + f.viewW);
    const ey = Math.min(WORLD_H, f.camY + f.viewH);
    if (ex <= sx || ey <= sy) return;
    ctx.drawImage(this.world, sx, sy, ex - sx, ey - sy, sx - f.camX, sy - f.camY, ex - sx, ey - sy);
  }

  private drawFlag(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const flag = this.flags[f.flagFrame]!;
    // Planted just right of the hiker, so the cloth flies clear of his face.
    ctx.drawImage(flag, APEX.x + 7 - f.camX, APEX.y + 3 - flag.height - f.camY);
  }

  private drawGroundPack(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const rect = LANDMARK_RECTS[GEAR_STOP];
    if (!f.packOnGround || !rect) return;
    this.pack ??= toCanvas(BACKPACK);
    ctx.drawImage(this.pack, rect.left - f.camX, rect.top - f.camY);
  }

  private drawHiker(ctx: CanvasRenderingContext2D, f: FrameInput): void {
    const { x, y, facing, frame, lift, costume, puff } = f.hiker;
    const key = `${costume ?? "hiker"}:${frame}:${facing}`;
    let canvas = this.hikers.get(key);
    if (!canvas) {
      canvas = toCanvas(costume ? COSTUMES[costume][frame] : HIKER_FRAMES[frame], facing === -1);
      this.hikers.set(key, canvas);
    }
    const left = Math.round(x) - Math.floor(canvas.width / 2) - f.camX;
    const top = Math.round(y) + 2 - canvas.height - lift - f.camY;
    ctx.drawImage(canvas, left, top);

    if (puff !== null) {
      const cloud = (this.puffs[puff] ??= toCanvas(PUFF_FRAMES[puff]));
      ctx.drawImage(cloud, Math.round(x) - Math.floor(cloud.width / 2) - f.camX, Math.round(y) - 18 - f.camY);
    }
  }
}
