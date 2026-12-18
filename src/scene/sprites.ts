import { hex, pack } from "./color";
import { OUTLINE } from "./palettes";

/**
 * Hand-authored pixel sprites. Each row is one line of pixels; "." is empty.
 * Outlines are generated, so every sprite reads against any part of the scene.
 */

export interface Bitmap {
  width: number;
  height: number;
  /** Packed ABGR colors, 0 = transparent. */
  data: Uint32Array;
}

type Palette = Record<string, string>;

const OUTLINE_PACKED = pack(OUTLINE);

export function decode(rows: readonly string[], palette: Palette, outline = true): Bitmap {
  const pad = outline ? 1 : 0;
  const width = Math.max(...rows.map((r) => r.length)) + pad * 2;
  const height = rows.length + pad * 2;
  const data = new Uint32Array(width * height);
  const colors = new Map(Object.entries(palette).map(([k, v]) => [k, pack(hex(v))]));

  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x]!;
      if (key === ".") continue;
      const color = colors.get(key);
      if (color === undefined) throw new Error(`Sprite key "${key}" has no color`);
      data[(y + pad) * width + x + pad] = color;
    }
  });

  if (outline) {
    const filled = data.slice();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (filled[y * width + x]) continue;
        const touches =
          (x > 0 && filled[y * width + x - 1]) ||
          (x < width - 1 && filled[y * width + x + 1]) ||
          (y > 0 && filled[(y - 1) * width + x]) ||
          (y < height - 1 && filled[(y + 1) * width + x]);
        if (touches) data[y * width + x] = OUTLINE_PACKED;
      }
    }
  }
  return { width, height, data };
}

export function toCanvas(bitmap: Bitmap, flip = false): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(bitmap.width, bitmap.height);
  const out = new Uint32Array(image.data.buffer);
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const sx = flip ? bitmap.width - 1 - x : x;
      out[y * bitmap.width + x] = bitmap.data[y * bitmap.width + sx]!;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Copies a bitmap into a larger pixel buffer, skipping transparent pixels. */
export function stamp(target: Uint32Array, targetWidth: number, bitmap: Bitmap, left: number, top: number): void {
  const targetHeight = target.length / targetWidth;
  for (let y = 0; y < bitmap.height; y++) {
    const ty = top + y;
    if (ty < 0 || ty >= targetHeight) continue;
    for (let x = 0; x < bitmap.width; x++) {
      const tx = left + x;
      const color = bitmap.data[y * bitmap.width + x]!;
      if (color && tx >= 0 && tx < targetWidth) target[ty * targetWidth + tx] = color;
    }
  }
}

/* ── Matias ──────────────────────────────────────────────────────────────
 * Drawn from his hiking photo: dark brown hair, ginger-brown moustache,
 * navy shell jacket, black backpack with chest strap and hip belt,
 * olive trekking pants, dark boots. Faces right; flipped for left.
 */
const HIKER_PALETTE: Palette = {
  H: "#3a281e",
  h: "#5e4231",
  S: "#e4b08a",
  s: "#c3866a",
  E: "#24181a",
  M: "#5c3520",
  J: "#2b344a",
  j: "#43516f",
  K: "#1b2131",
  B: "#111217",
  P: "#5b5d38",
  p: "#42442a",
  O: "#2c231e",
};

const HEAD = [
  ".....HhHH....",
  "....HHHHhHH..",
  "...HHHHHHHHH.",
  "...HHHSSSSSS.",
  "...HHSSESSES.",
  "...HHSSSSSSSs",
  "....HsMMMMMs.",
  ".....sSSSSs..",
];
const HEAD_BLINK = HEAD.map((row, i) => (i === 4 ? "...HHSSsSSsS." : row));

const TORSO = [
  ".....KJJJK...",
  "..BBJJJJJjJ..",
  "..BBJJJJBjJJ.",
  "..BBJKJJBjJJ.",
  "..BBJKJJBJJJ.",
  "..BBBBBBBBJS.",
  "...JJJJJJJ...",
];

const LEGS_STAND = [
  "....PPPPPP...",
  "....PPpPPP...",
  "....PP..PP...",
  "....Pp..Pp...",
  "....PP..PP...",
  "....OOO.OOO..",
];

const LEGS_STRIDE = [
  "....PPPPPP...",
  "...PPP..PPP..",
  "...PP....PP..",
  "..PP......Pp.",
  "..Pp......PP.",
  ".OOO......OOO",
];

const LEGS_PASS = [
  "....PPPPPP...",
  "....PPPPPp...",
  "....PP.PPp...",
  "....Pp..PO...",
  "....PP..OO...",
  "....OOO......",
];

export const HIKER_FRAMES = {
  stand: decode([...HEAD, ...TORSO, ...LEGS_STAND], HIKER_PALETTE),
  blink: decode([...HEAD_BLINK, ...TORSO, ...LEGS_STAND], HIKER_PALETTE),
  stride: decode([...HEAD, ...TORSO, ...LEGS_STRIDE], HIKER_PALETTE),
  pass: decode([...HEAD, ...TORSO, ...LEGS_PASS], HIKER_PALETTE),
} as const;

export type HikerFrame = keyof typeof HIKER_FRAMES;

/* ── Costumes ─────────────────────────────────────────────────────────────
 * Outfits for parts of the climb, drawn to the same feet line as the hiker
 * so the swap does not jump.
 */
const blinkOf = (rows: readonly string[]) => rows.map((row) => row.replace(/E/g, "s"));

/** Kangaroo onesie from Australia until FitManager: hood with tall ears, pale belly with a pouch, a tail and big feet. */
const ROO_PALETTE: Palette = {
  ...HIKER_PALETTE,
  K: "#b8763e",
  k: "#8a5228",
  i: "#e6a59a",
  L: "#e6c08c",
  l: "#a8743e",
};
const ROO_ROWS = [
  "....Ki...Ki..",
  "....Ki...Ki..",
  "....KK...KK..",
  "...KKKKKKKKK.",
  "...KKKSSSSSSK",
  "...KKSSESSESK",
  "...KKSSSSSSSs",
  "...KKsMMMMMsK",
  "...KKKsSSSsK.",
  ".....KKKKK...",
  "...KKKLLLLKK.",
  "...KKLLLLLLKS",
  "..KKKLllllLK.",
  "..KKKLLLLLLK.",
  ".kKKKLLLLLK..",
  "kk.KKKKKKKK..",
  "k...KKKKKK...",
  "k...KKKKKK...",
  "kk..KK..KK...",
  ".k..KK..KK...",
  "....Kk..Kk...",
  "....KKKKKKKKK",
];

/**
 * From the gear check to the summit he carries the red pack he picked up there,
 * in place of his black one. Same drawing, so he walks exactly as before.
 */
const PACKED_PALETTE: Palette = { ...HIKER_PALETTE, B: "#c4573a" };
const packed = (legs: readonly string[], head = HEAD) => decode([...head, ...TORSO, ...legs], PACKED_PALETTE);

const ROO = decode(ROO_ROWS, ROO_PALETTE);

/** Every outfit has the hiker's four frames. The kangaroo hops, so it keeps one pose for all of them. */
export const COSTUMES: Record<"kangaroo" | "packed", Record<HikerFrame, Bitmap>> = {
  kangaroo: { stand: ROO, blink: decode(blinkOf(ROO_ROWS), ROO_PALETTE), stride: ROO, pass: ROO },
  packed: {
    stand: packed(LEGS_STAND),
    blink: packed(LEGS_STAND, HEAD_BLINK),
    stride: packed(LEGS_STRIDE),
    pass: packed(LEGS_PASS),
  },
};

export type Costume = keyof typeof COSTUMES;

/** A puff of smoke that hides the outfit change, two frames. */
const PUFF_PALETTE: Palette = { w: "#f4f1ea", g: "#c9c4ba" };
export const PUFF_FRAMES = [
  decode(
    [
      "....ww.ww....",
      "..wwwwwwwww..",
      ".wwgwwwwwgww.",
      "wwwwwwgwwwwww",
      ".wwwwwwwwwwww",
      "wwgwwwwwwgww.",
      ".wwwwwgwwwww.",
      "..wwwwwwwww..",
      "....ww.www...",
    ],
    PUFF_PALETTE,
  ),
  decode(
    [
      ".w.........w.",
      "...ww...ww...",
      ".w..g...g..w.",
      "w.....w.....w",
      "..g.......g..",
      "w.....w.....w",
      ".w..g...g..w.",
      "...ww...ww...",
      ".w.........w.",
    ],
    PUFF_PALETTE,
  ),
] as const;

/* ── Landmarks ─────────────────────────────────────────────────────────── */

export const SIGNPOST = decode(
  [
    "WWWWWWWWW",
    "WwwwwwwwW",
    "WwccwcwwW",
    "WwwwwwwwW",
    "WWWWWWWWW",
    "....b....",
    "....W....",
    "....W....",
    "....W....",
    "...bWb...",
  ],
  { W: "#7a5030", w: "#b07a45", b: "#4a2e1c", c: "#ecdcb4" },
);

export const TENT = decode(
  [
    ".....O.....",
    "....OOd....",
    "...OOOdd...",
    "..OOOzddd..",
    ".OOOzzdddd.",
    "OOOOzzddddd",
  ],
  { O: "#da7a30", d: "#a4501f", z: "#3a1e14" },
);

const PROGRESS_SEGMENTS = 7;

/**
 * A trail-progress sign: a wooden board with a bar that fills a little more
 * at every stop, topped with a star.
 */
export function progressSign(filled: number): Bitmap {
  const bar = (on: string, off: string) =>
    Array.from({ length: PROGRESS_SEGMENTS }, (_, i) => (i < filled ? on : off)).join("");
  return decode(
    [
      ".....s.....",
      "....sSs....",
      "HHHHHsHHHHH",
      "wDDDDDDDDDw",
      `wD${bar("G", "e")}Dw`,
      `wD${bar("g", "E")}Dw`,
      "wDDDDDDDDDw",
      "WWWWWWWWWWW",
      "....pPp....",
      "....pPp....",
      "....pPp....",
      "....pPp....",
    ],
    {
      s: "#f6b40e",
      S: "#fff3b0",
      H: "#e3a868",
      w: "#c98a4b",
      W: "#8a5a32",
      D: "#2a2340",
      G: "#b8f59a",
      g: "#4fcf6a",
      e: "#5a4f78",
      E: "#463c60",
      p: "#7a4e2c",
      P: "#a06a3e",
    },
  );
}

/** Australia's flag, planted at the travel stop: Union Jack canton, Commonwealth star, Southern Cross. */
export const AUS_FLAG = decode(
  [
    "pwbrbwbbbbbb",
    "prrrrrbbbwbb",
    "pwbrbwbbbbbw",
    "pbbbbbbbwbbb",
    "pbbwbbbbbbbb",
    "pbbbbbbbbwbb",
    ...Array.from({ length: 9 }, () => "p..........."),
  ],
  { p: "#d9d2cc", b: "#24408e", r: "#d0283a", w: "#fbfbf8" },
);

/** Argentina's flag on the summit, two frames of wind. */
const FLAG_PALETTE: Palette = { p: "#d9d2cc", a: "#79b0e0", w: "#fbfbf8", s: "#f6b40e" };
const POLE = Array.from({ length: 14 }, () => "p..........");

export const FLAG_FRAMES = [
  decode(
    ["paaaaaaaaaa", "paaaaaaaaaa", "pwwwwsswwww", "pwwwwsswwww", "paaaaaaaaaa", "paaaaaaaaaa", ...POLE],
    FLAG_PALETTE,
  ),
  // The fly end lifts in the wind: its half sits one row lower.
  decode(
    ["paaaaa.....", "paaaaaaaaaa", "pwwwwsaaaaa", "pwwwwsswwww", "paaaaaswwww", "paaaaaaaaaa", "p.....aaaaa", ...POLE.slice(1)],
    FLAG_PALETTE,
  ),
] as const;

/** The pack, set down at the gear check. */
export const BACKPACK = decode(
  ["...kkk...", "..kPPPk..", ".kPpppPk.", "kPPPPPPPk", "kPPwwwPPk", "kPPwwwPPk", "kPPPPPPPk", ".kkkkkkk."],
  { k: "#3a2420", P: "#c4573a", p: "#8c3626", w: "#e0a77c" },
);
