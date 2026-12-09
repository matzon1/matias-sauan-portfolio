/** Accent warms from meadow-flower yellow at the trailhead to alpenglow pink at the summit. */
const ACCENTS = ["#f2b63d", "#f2b63d", "#f4a94a", "#f59f5c", "#f3956c", "#f18c7f", "#ef8790", "#ee8aa0"];

export function accentFor(index: number): string {
  return ACCENTS[Math.max(0, Math.min(index, ACCENTS.length - 1))]!;
}
