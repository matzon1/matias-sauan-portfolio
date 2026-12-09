/** Icons drawn on a 7×7 pixel grid, so they share the scene's pixel language. */
const GLYPHS = {
  up: [".......", "...#...", "..###..", ".##.##.", "##...##", ".......", "......."],
  down: [".......", ".......", "##...##", ".##.##.", "..###..", "...#...", "......."],
  external: ["..#####", ".....##", "....#.#", "...#..#", "..#....", ".#.....", "#......"],
  mail: ["#######", "##...##", "#.#.#.#", "#..#..#", "#.....#", "#######", "......."],
  flag: ["#####..", "#...###", "#.....#", "#####.#", "#...###", "#......", "#......"],
} as const;

export type IconName = keyof typeof GLYPHS;

/** Merges each row's runs of filled pixels into single rects. */
const RECTS = Object.fromEntries(
  Object.entries(GLYPHS).map(([name, rows]) => {
    const rects: { x: number; y: number; w: number }[] = [];
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        if (row[x] !== "#") {
          x++;
          continue;
        }
        const start = x;
        while (row[x] === "#") x++;
        rects.push({ x: start, y, w: x - start });
      }
    });
    return [name, rects];
  }),
) as Record<IconName, { x: number; y: number; w: number }[]>;

export function PixelIcon({ name, className = "size-3.5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={className} fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      {RECTS[name].map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} />
      ))}
    </svg>
  );
}
