/**
 * LinkedIn banner (1584 × 396): the summit at dusk, drawn by the site's own
 * renderer so it matches the portfolio pixel for pixel.
 */
import "./banner.css";
import { APEX } from "../scene/geometry";
import { paintWorld } from "../scene/paintWorld";
import { SceneRenderer } from "../scene/renderFrame";

const BANNER_W = 1584;
const BANNER_H = 396;
/** Screen pixels per art pixel: chunky enough to read at LinkedIn's small display size. */
const SCALE = 6;
/** Where the hiker stands, as fractions of the banner. Clear of the profile photo (bottom-left). */
const HIKER_AT = { x: 0.64, y: 0.6 };

/** Art pixels the distant ranges are pushed down by. */
const RANGE_DROP = 24;

const canvas = document.querySelector<HTMLCanvasElement>(".banner-scene")!;
const ctx = canvas.getContext("2d")!;
const viewW = BANNER_W / SCALE;
const viewH = BANNER_H / SCALE;
canvas.width = viewW;
canvas.height = viewH;
canvas.style.width = `${BANNER_W}px`;
canvas.style.height = `${BANNER_H}px`;
ctx.imageSmoothingEnabled = false;

new SceneRenderer(paintWorld()).draw(ctx, {
  viewW,
  viewH,
  camX: Math.round(APEX.x - viewW * HIKER_AT.x),
  camY: Math.round(APEX.y - viewH * HIKER_AT.y),
  daylight: 1,
  // Sink the distant ranges below the frame so the summit stands against open sky.
  horizonStart: viewH + RANGE_DROP,
  // The moon sits in this top-left share of the frame, up and left of the summit.
  openW: 0.46,
  openH: 1,
  hiker: { x: APEX.x, y: APEX.y, facing: 1, frame: "stand", lift: 0, costume: null, puff: null },
  flagFrame: 0,
  packOnGround: true,
  fireworks: null,
});

document.fonts.ready.then(() => document.body.setAttribute("data-ready", ""));
