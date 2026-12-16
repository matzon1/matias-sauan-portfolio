# Matias Sauan: the trail

**Live:** https://matiassauan.com

A pixel-art portfolio. Visitors climb one switchback trail with a pixel-art Matias, from a morning valley to a dusk summit. Each stop holds one part of the CV.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build in dist/
```

## Where things live

| Path | What it does |
| --- | --- |
| `src/content/stops.ts` | All the text. One entry per stop, trailhead first. Edit this to update the site. |
| `src/scene/geometry.ts` | World size, mountain silhouette, the trail path and where the 8 stops sit. |
| `src/scene/paintWorld.ts` | Bakes the mountain once (terrain, river, flowers, trail, trees, landmarks) into a canvas. |
| `src/scene/renderFrame.ts` | Per frame: sky by time of day, sun and moon, distant ranges, world crop, flag, hiker. |
| `src/scene/sprites.ts` | Hand-drawn pixel sprites (Matias, signpost, tent, progress signs, Australian flag, backpack, Argentine flag). |
| `src/scene/palettes.ts` | Every color ramp in the scene. |
| `src/hooks/useClimb.ts` | Turns page scroll into a position on the trail; step, jump and deep links. |
| `src/components/` | Canvas stage, dialog box, stop content, trail map. |

The number of stops in `stops.ts` must match `STOP_CORNERS` in `geometry.ts` (the dev build checks this).

## Controls

Scroll to walk. Arrow keys or the dialog's arrows step stop to stop. The trail map (wide screens) jumps anywhere. Each stop has a shareable URL, for example `/#fitmanager`. Tabbing into a stop's links walks the hiker there, and the whole CV is readable by screen readers. Decorative motion stops under `prefers-reduced-motion`.

## Deploy

Docker image and server steps: see [deploy/DEPLOY.md](deploy/DEPLOY.md).
