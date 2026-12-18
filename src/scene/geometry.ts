import { createRng, fbm } from "./noise";

/** World size in logical pixels. The camera crops a viewport out of it. */
export const WORLD_W = 480;
export const WORLD_H = 1720;

/** Flat summit top centre. */
export const APEX = { x: 300, y: 118 } as const;
export const SUMMIT_HALF_WIDTH = 3;
/** Valley floor horizon (meadow begins below this line). */
export const MEADOW_Y = 1420;
export const TRAILHEAD_Y = 1500;

/** Material bands on the mountain, by world y. */
export const BANDS = { snow: 430, rock: 770, scrub: 890 } as const;

const LEFT_SLOPE = 0.15;
const RIGHT_SLOPE = 1.1;
const SEED = 2028;

function ridgeJag(y: number, seed: number): number {
  const fade = Math.min(1, (y - APEX.y) / 70);
  return (fbm(y / 22, 0.5, seed, 3) - 0.5) * 16 * fade;
}

export function ridgeLeftSmooth(y: number): number {
  return APEX.x - SUMMIT_HALF_WIDTH - (y - APEX.y) * LEFT_SLOPE;
}

export function ridgeRightSmooth(y: number): number {
  return APEX.x + SUMMIT_HALF_WIDTH + (y - APEX.y) * RIGHT_SLOPE;
}

export function ridgeLeft(y: number): number {
  return ridgeLeftSmooth(y) + ridgeJag(y, SEED);
}

export function ridgeRight(y: number): number {
  return ridgeRightSmooth(y) + ridgeJag(y, SEED + 7);
}

export function meadowTop(x: number): number {
  return MEADOW_Y + (fbm(x / 26, 3.5, SEED + 3, 3) - 0.5) * 8;
}

/** Centre line the switchbacks swing around; the camera follows it too. */
export function trailCenter(y: number): number {
  const xl = ridgeLeftSmooth(y);
  const xr = Math.min(WORLD_W - 24, ridgeRightSmooth(y));
  return Math.min(xl + 60, (xl + xr) / 2);
}

function swing(y: number): number {
  const xl = ridgeLeftSmooth(y);
  const xr = Math.min(WORLD_W - 24, ridgeRightSmooth(y));
  return Math.max(0, Math.min(36, (xr - xl) / 2 - 10));
}

export interface Point {
  x: number;
  y: number;
}

const LEGS = 24;
const SUBDIVISIONS = 14;

/** Switchback corners, trailhead first, summit last. */
function buildCorners(): Point[] {
  const rng = createRng(SEED);
  const corners: Point[] = [];
  for (let k = 0; k <= LEGS; k++) {
    const y = TRAILHEAD_Y - (k * (TRAILHEAD_Y - APEX.y)) / LEGS;
    if (k === LEGS) {
      corners.push({ x: APEX.x, y: APEX.y });
      break;
    }
    const side = k % 2 === 0 ? -1 : 1;
    const x = trailCenter(y) + side * swing(y) * (0.8 + rng() * 0.3);
    corners.push({ x, y });
  }
  return corners;
}

/** Each leg bows a little so the path reads as walked, not ruled. */
function buildPath(corners: Point[]): Point[] {
  const rng = createRng(SEED + 1);
  const path: Point[] = [];
  for (let k = 0; k < corners.length - 1; k++) {
    const a = corners[k]!;
    const b = corners[k + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bow = (rng() - 0.5) * 8;
    for (let i = 0; i < SUBDIVISIONS; i++) {
      const t = i / SUBDIVISIONS;
      const off = Math.sin(Math.PI * t) * bow;
      path.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
    }
  }
  path.push(corners[corners.length - 1]!);
  return path;
}

export const CORNERS = buildCorners();
export const PATH = buildPath(CORNERS);

/** Switchback corners that hold a stop, in climbing order. */
const STOP_CORNERS = [0, 3, 6, 9, 13, 16, 20, 24] as const;

const cumulative: number[] = [0];
for (let i = 1; i < PATH.length; i++) {
  const a = PATH[i - 1]!;
  const b = PATH[i]!;
  cumulative.push(cumulative[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
}

export const TRAIL_LENGTH = cumulative[cumulative.length - 1]!;

export interface StopSite {
  corner: number;
  point: Point;
  /** Distance along the trail, in logical pixels. */
  distance: number;
  /** Elevation shown in the interface, in metres. */
  elevation: number;
}

export function elevationAt(y: number): number {
  return Math.round((800 + (TRAILHEAD_Y - y) * 1.6) / 10) * 10;
}

export const STOP_SITES: readonly StopSite[] = STOP_CORNERS.map((corner) => {
  const index = corner * SUBDIVISIONS;
  const point = PATH[index]!;
  return { corner, point, distance: cumulative[index]!, elevation: elevationAt(point.y) };
});

export interface TrailPose extends Point {
  /** Horizontal direction of the trail at this point: -1 left, 1 right. */
  heading: -1 | 1;
}

export function poseAt(distance: number): TrailPose {
  const d = Math.max(0, Math.min(TRAIL_LENGTH, distance));
  let lo = 0;
  let hi = cumulative.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid]! <= d) lo = mid;
    else hi = mid;
  }
  const a = PATH[lo]!;
  const b = PATH[hi]!;
  const span = cumulative[hi]! - cumulative[lo]! || 1;
  const t = (d - cumulative[lo]!) / span;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading: b.x >= a.x ? 1 : -1,
  };
}

/** Scroll can rest a while at each stop before the walk begins. */
export const DWELL = 0.24;

/**
 * Maps a fractional stop position (0 = trailhead, n-1 = summit) to a distance
 * along the trail, holding the hiker at each stop for part of the scroll.
 */
export function distanceForStopPosition(position: number): number {
  const last = STOP_SITES.length - 1;
  const p = Math.max(0, Math.min(last, position));
  const i = Math.min(Math.floor(p), last - 1);
  const t = p - i;
  const u = Math.max(0, Math.min(1, (t - DWELL) / (1 - 2 * DWELL)));
  const from = STOP_SITES[i]!.distance;
  const to = STOP_SITES[i + 1]!.distance;
  return from + (to - from) * u;
}

/**
 * The inverse of distanceForStopPosition: the stop position that shows the
 * hiker at this distance. At a stop it returns the stop itself, mid-dwell.
 */
export function stopPositionForDistance(distance: number): number {
  const last = STOP_SITES.length - 1;
  if (distance <= 0) return 0;
  if (distance >= STOP_SITES[last]!.distance) return last;
  let i = 0;
  while (i < last - 1 && distance >= STOP_SITES[i + 1]!.distance) i++;
  const from = STOP_SITES[i]!.distance;
  const to = STOP_SITES[i + 1]!.distance;
  if (distance <= from) return i;
  return i + DWELL + ((distance - from) / (to - from)) * (1 - 2 * DWELL);
}
