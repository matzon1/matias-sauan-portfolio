import { hex, mix, pack, unpack, type Ramp } from "./color";
import {
  APEX,
  BANDS,
  CORNERS,
  MEADOW_Y,
  PATH,
  STOP_SITES,
  WORLD_H,
  WORLD_W,
  meadowTop,
  ridgeLeft,
  ridgeRight,
} from "./geometry";
import { bayer, clamp01, createRng, fbm, hash2, smoothstep, valueNoise } from "./noise";
import { BANK, FLOWERS, RAMPS, TRAIL } from "./palettes";
import { AUS_FLAG, BACKPACK, SIGNPOST, TENT, progressSign, stamp, type Bitmap } from "./sprites";

/**
 * Bakes the whole mountain once into a canvas at native resolution.
 * Sky stays transparent; the frame renderer paints sky and distant ranges behind it.
 */

const SEED = 1987;

/** Ramps stepped from dusk (index 0, near the summit) to afternoon gold. */
const DUSK_STEPS = 6;
function blendRamps(from: Ramp, to: Ramp): Ramp[] {
  return Array.from({ length: DUSK_STEPS }, (_, k) =>
    from.map((c, i) => pack(mix(unpack(c), unpack(to[i]!), k / (DUSK_STEPS - 1)))),
  );
}
const SNOW_BY_HOUR = blendRamps(RAMPS.snowDusk, RAMPS.snowGold);
const ROCK_BY_HOUR = blendRamps(RAMPS.rockDusk, RAMPS.rockGold);
const TRUNK = pack(hex("#2b1d15"));

/**
 * Landmark at each stop, trailhead first. The summit flag is animated and the
 * gear-check pack can be picked up, so both are drawn per frame instead.
 */
export const STOP_LANDMARKS: readonly (Bitmap | null)[] = [
  SIGNPOST,
  TENT,
  progressSign(3),
  progressSign(4),
  AUS_FLAG,
  progressSign(6),
  BACKPACK,
  null,
];

/** Quantises light into a ramp index; dither only softens the band edges. */
function shadeIndex(light: number, x: number, y: number, steps: number, dither = 1): number {
  const i = Math.floor(light * steps + (bayer(x, y) - 0.5) * dither);
  return i < 0 ? 0 : i >= steps ? steps - 1 : i;
}

function pick(r: Ramp, i: number): number {
  return r[Math.max(0, Math.min(r.length - 1, i))]!;
}

function riverCenter(y: number): number {
  return 80 - (y - MEADOW_Y) * 0.2 + Math.sin((y - MEADOW_Y) / 22) * 7;
}

function riverWidth(y: number): number {
  return 2 + (y - MEADOW_Y) * 0.06;
}

function trailRamp(y: number): Ramp {
  if (y < BANDS.snow) return TRAIL.snow;
  if (y < BANDS.scrub) return TRAIL.scree;
  return TRAIL.dirt;
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function landmarkRects(): (Rect | null)[] {
  return STOP_SITES.map((site, i) => {
    const bitmap = STOP_LANDMARKS[i];
    if (!bitmap) return null;
    const corner = CORNERS[site.corner]!;
    const neighbor = CORNERS[site.corner === 0 ? 1 : site.corner - 1]!;
    const outsideLeft = corner.x < neighbor.x;
    const px = Math.round(site.point.x);
    const left = outsideLeft ? px - 5 - bitmap.width : px + 5;
    return { left, top: Math.round(site.point.y) + 2 - bitmap.height, width: bitmap.width, height: bitmap.height };
  });
}

export const LANDMARK_RECTS = landmarkRects();

/** Stop whose landmark, the pack, the hiker picks up and carries to the summit. */
export const GEAR_STOP = 6;

export function paintWorld(): HTMLCanvasElement {
  const W = WORLD_W;
  const H = WORLD_H;
  const buf = new Uint32Array(W * H);

  const ridgeL = new Float32Array(H);
  const ridgeR = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    ridgeL[y] = ridgeLeft(y);
    ridgeR[y] = ridgeRight(y);
  }
  const meadowT = new Float32Array(W);
  for (let x = 0; x < W; x++) meadowT[x] = meadowTop(x);

  // Height field for the mountain face: spurs and couloirs running down and to the right,
  // warped so they wander, over a broad base. Lighting this field gives each spur a lit face.
  const top = APEX.y - 2;
  const bottom = MEADOW_Y + 8;
  const height = new Float32Array(W * H);
  for (let y = top; y < bottom; y++) {
    for (let x = 0; x < W; x++) {
      const warp = (fbm(x / 30, y / 30, SEED + 9, 2) - 0.5) * 0.7;
      const u = (x * 0.9 - y * 0.42) / 22 + warp;
      const spur = 1 - Math.abs(valueNoise(u, 0.5, SEED + 10) * 2 - 1);
      height[y * W + x] = 0.62 * spur + 0.38 * fbm(x / 60, y / 60, SEED, 3);
    }
  }
  // Kept for planting: trees take their shade from the slope under them.
  const lightMap = new Float32Array(W * H);
  const bandMap = new Float32Array(W * H);
  const h = (x: number, y: number) => height[Math.max(top, Math.min(bottom - 1, y)) * W + Math.max(0, Math.min(W - 1, x))]!;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;

      if (y >= meadowT[x]!) {
        buf[i] = meadowPixel(x, y);
        continue;
      }
      if (y < APEX.y || x < ridgeL[y]! || x > ridgeR[y]!) continue;

      // Light from the upper left; the ridge crest catches it, the east face falls into shadow.
      const slope = (h(x - 2, y - 1) - h(x + 2, y + 1)) * 3;
      const crest = 0.16 * (1 - clamp01((x - ridgeL[y]!) / 46));
      const shadowLine = APEX.x + (y - APEX.y) * 0.4 + (fbm(y / 14, 9.5, SEED + 2, 2) - 0.5) * 18;
      const eastFace = x > shadowLine ? -0.26 * (1 - smoothstep(700, 1000, y)) : 0;
      const light = clamp01(0.5 + slope + crest + eastFace);
      lightMap[i] = light;

      const yy = y + (fbm(x / 26, y / 26, SEED + 4, 3) - 0.5) * 70;
      bandMap[i] = yy;
      const hour = Math.round(smoothstep(330, 620, yy + (bayer(x, y) - 0.5) * 24) * (DUSK_STEPS - 1));
      const snowRamp = SNOW_BY_HOUR[hour]!;
      const rockRamp = ROCK_BY_HOUR[hour]!;
      const idx = shadeIndex(light, x, y, 5, 0.55);

      if (yy < BANDS.snow) {
        const snowy = light + (fbm(x / 20, y / 20, SEED + 5, 2) - 0.5) * 0.3 > 0.36;
        buf[i] = snowy ? pick(snowRamp, idx) : pick(rockRamp, idx - 1);
      } else if (yy < BANDS.rock) {
        const patch = fbm(x / 26, y / 26, SEED + 6, 2);
        const snowy = patch > 0.58 && light > 0.5;
        buf[i] = snowy ? pick(snowRamp, idx) : pick(rockRamp, idx);
      } else if (yy < BANDS.scrub) {
        const grassy = fbm(x / 12, y / 12, SEED + 7, 2) > 0.45;
        buf[i] = grassy ? pick(RAMPS.scrub, idx) : pick(RAMPS.rockGold, idx);
      } else {
        buf[i] = pick(RAMPS.forestFloor, idx);
      }
    }
  }

  const reserved = new Uint8Array(W * H);
  paintTrail(buf, reserved);
  const rects = LANDMARK_RECTS;
  for (const r of rects) if (r) reserveRect(reserved, r, 3);
  plantTrees(buf, reserved, ridgeL, meadowT, lightMap, bandMap);
  STOP_LANDMARKS.forEach((bitmap, i) => {
    const r = rects[i];
    if (bitmap && r && i !== GEAR_STOP) stamp(buf, W, bitmap, r.left, r.top);
  });

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  new Uint32Array(image.data.buffer).set(buf);
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function meadowPixel(x: number, y: number): number {
  const rx = riverCenter(y);
  const half = riverWidth(y) / 2;
  const d = Math.abs(x - rx);

  if (d < half) {
    const ripple = fbm(x / 3, y / 1.4, SEED + 11, 2);
    const light = clamp01(0.35 + (ripple - 0.5) * 1.6 + (1 - d / half) * 0.25);
    return pick(RAMPS.water, shadeIndex(light, x, y, 5));
  }
  if (d < half + 1.6) return pick(BANK, hash2(x, y, SEED) < 0.3 ? 2 : x < rx ? 0 : 1);

  const near = smoothstep(MEADOW_Y, MEADOW_Y + 300, y);
  const cluster = fbm(x / 7, y / 5, SEED + 12, 2);
  if (cluster > 0.58 && hash2(x, y, SEED + 13) < 0.05 + near * 0.32) {
    return FLOWERS[Math.floor(hash2(x, y, SEED + 14) * FLOWERS.length)]!;
  }

  const strokes = fbm((x * 0.6 + y) / 14, (y - x * 0.6) / 3.5, SEED + 8, 3);
  const patches = fbm(x / 40, y / 30, SEED + 9, 2);
  const haze = 1 - smoothstep(MEADOW_Y, MEADOW_Y + 24, y);
  const light = clamp01(0.42 + (strokes - 0.5) * 1.1 + (patches - 0.5) * 0.7 - haze * 0.15);
  return pick(RAMPS.meadow, shadeIndex(light, x, y, 5));
}

function paintTrail(buf: Uint32Array, reserved: Uint8Array): void {
  const W = WORLD_W;
  const samples: [number, number][] = [];
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i]!;
    const b = PATH[i + 1]!;
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      samples.push([Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t)]);
    }
  }
  const put = (x: number, y: number, color: number) => {
    if (x < 0 || x >= W || y < 0 || y >= WORLD_H) return;
    buf[y * W + x] = color;
  };
  // Lower edge first, tread on top, so the edge only shows on the downhill side.
  for (const [x, y] of samples) {
    const r = trailRamp(y);
    for (let dx = -1; dx <= 1; dx++) put(x + dx, y + 1, r[0]!);
  }
  for (const [x, y] of samples) {
    const r = trailRamp(y);
    for (let dx = -1; dx <= 1; dx++) put(x + dx, y, hash2(x + dx, y, SEED + 20) < 0.2 ? r[2]! : r[1]!);
  }
  for (const [x, y] of samples) reserveRect(reserved, { left: x, top: y, width: 1, height: 1 }, 4);
}

function reserveRect(reserved: Uint8Array, r: Rect, margin: number): void {
  for (let y = r.top - margin; y < r.top + r.height + margin; y++) {
    if (y < 0 || y >= WORLD_H) continue;
    for (let x = r.left - margin; x < r.left + r.width + margin; x++) {
      if (x >= 0 && x < WORLD_W) reserved[y * WORLD_W + x] = 1;
    }
  }
}

function isFree(reserved: Uint8Array, cx: number, baseY: number, halfWidth: number, treeHeight: number): boolean {
  for (let y = baseY - treeHeight; y <= baseY + 1; y++) {
    if (y < 0 || y >= WORLD_H) return false;
    for (let x = cx - halfWidth; x <= cx + halfWidth; x++) {
      if (x < 0 || x >= WORLD_W || reserved[y * WORLD_W + x]) return false;
    }
  }
  return true;
}

function plantTrees(
  buf: Uint32Array,
  reserved: Uint8Array,
  ridgeL: Float32Array,
  meadowT: Float32Array,
  lightMap: Float32Array,
  bandMap: Float32Array,
): void {
  const rng = createRng(SEED + 30);
  for (let gy = BANDS.rock; gy < WORLD_H; gy += 3) {
    for (let gx = 0; gx < WORLD_W; gx += 4) {
      const x = gx + Math.floor(rng() * 4);
      const y = gy + Math.floor(rng() * 3);
      if (y >= WORLD_H) continue;
      const horizon = meadowT[x]!;
      const onMountain = y < horizon && x >= ridgeL[y]! + 2;
      const valleyEdge = Math.abs(y - horizon - 1) <= 2 && x < ridgeL[Math.min(y, WORLD_H - 1)]! + 4;
      const inMeadow = y > horizon + 6;

      let density = 0;
      let size = 0;
      let shade = 0;
      const jitter = 0.75 + rng() * 0.5;
      if (onMountain) {
        const band = bandMap[y * WORLD_W + x]!;
        const depth = (y - BANDS.scrub) / (MEADOW_Y - BANDS.scrub);
        density = band < BANDS.scrub ? 0.05 : 0.42 + 0.22 * Math.sin(Math.min(1, depth) * Math.PI);
        shade = Math.round((lightMap[y * WORLD_W + x]! - 0.5) * 3);
        size = (6 + 8 * clamp01(depth)) * jitter;
      } else if (valleyEdge) {
        density = 0.7;
        size = 4 + rng() * 3;
      } else if (inMeadow) {
        density = 0.006;
        size = 11 + rng() * 6;
      }
      if (density === 0 || rng() > density) continue;

      const treeHeight = Math.max(4, Math.round(size));
      const halfWidth = Math.round(treeHeight * 0.3);
      if (!isFree(reserved, x, y, halfWidth, treeHeight)) continue;
      if (inMeadow && Math.abs(x - riverCenter(y)) < riverWidth(y) / 2 + halfWidth + 2) continue;
      drawPine(buf, x, y, treeHeight, shade, rng);
    }
  }
}

function drawPine(buf: Uint32Array, cx: number, baseY: number, treeHeight: number, shade: number, rng: () => number): void {
  const W = WORLD_W;
  const put = (x: number, y: number, color: number) => {
    if (x >= 0 && x < W && y >= 0 && y < WORLD_H) buf[y * W + x] = color;
  };
  put(cx, baseY, TRUNK);
  put(cx, baseY - 1, TRUNK);
  const rows = treeHeight - 2;
  for (let r = 0; r < rows; r++) {
    const y = baseY - 2 - (rows - 1 - r);
    let hw = Math.round(((r + 1) / rows) * treeHeight * 0.3);
    if (r > 2 && r % 3 === 0) hw = Math.max(0, hw - 1);
    for (let dx = -hw; dx <= hw; dx++) {
      let idx = dx === -hw && hw > 0 ? 3 : dx <= 0 ? 2 : dx === hw ? 0 : 1;
      if (dx < 0 && rng() < 0.16) idx += 1;
      put(cx + dx, y, pick(RAMPS.pine, idx + shade));
    }
  }
}
