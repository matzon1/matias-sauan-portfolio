/** Small color helpers shared by the baked world and the per-frame renderer. */

export type RGB = readonly [number, number, number];

export function hex(value: string): RGB {
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function css(c: RGB): string {
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** Packs a color for a little-endian Uint32Array view over ImageData (ABGR). */
export function pack(c: RGB): number {
  return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
}

export function unpack(c: number): RGB {
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
}

/** A ramp is an ordered list of packed colors, darkest first. */
export type Ramp = readonly number[];

export function ramp(...stops: string[]): Ramp {
  return stops.map((s) => pack(hex(s)));
}
