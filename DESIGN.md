---
name: Matias Sauan — The Climb
description: A pixel-art switchback trail from morning valley to alpenglow summit, one CV chapter per stop.
colors:
  ink: "#1d1829"
  ink-raised: "#2a2340"
  ink-deep: "#120e1b"
  snow: "#f3eef6"
  haze: "#bcb1cd"
  accent-trailhead: "#f2b63d"
  accent-summit: "#ee8aa0"
  scene-outline: "#1a1322"
  sky-morning: "#7c94b2"
  meadow: "#768834"
  river: "#9db1b7"
  sky-dusk: "#7e507c"
  alpenglow-snow: "#dc8f9e"
typography:
  display:
    fontFamily: "Pixelify Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1
  headline:
    fontFamily: "Pixelify Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Pixelify Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.375
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Silkscreen, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1
  label-sm:
    fontFamily: "Silkscreen, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1
rounded:
  none: "0px"
spacing:
  px: "4px"
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.75rem"
components:
  dialog-box:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.snow}"
    rounded: "{rounded.none}"
    padding: "1.25rem 1.25rem 1.5rem"
  dialog-footer:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.haze}"
    typography: "{typography.label-sm}"
    padding: "0.5rem 0.75rem"
  button-primary:
    backgroundColor: "{colors.accent-trailhead}"
    textColor: "{colors.ink-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.6rem 0.95rem"
  button-secondary:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.snow}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.6rem 0.95rem"
  icon-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.snow}"
    rounded: "{rounded.none}"
    size: "2.5rem"
  icon-button-hover:
    backgroundColor: "{colors.accent-trailhead}"
    textColor: "{colors.ink-deep}"
  contact-link:
    backgroundColor: "{colors.ink-deep}"
    textColor: "{colors.snow}"
    rounded: "{rounded.none}"
    padding: "0.7rem 0.85rem"
  trail-map-item:
    textColor: "{colors.haze}"
    typography: "{typography.label-sm}"
    padding: "0.4rem 0.5rem 0.4rem 0.25rem"
  trail-map-item-active:
    textColor: "{colors.accent-trailhead}"
  name-plate:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.snow}"
    typography: "{typography.label}"
    padding: "0.5rem 0.75rem"
---

# Design System: Matias Sauan — The Climb

## Overview

**Creative North Star: "The Day's Climb"**

The whole page is one switchback trail walked in a single day. A hand-baked canvas landscape, painted at native low resolution and integer-scaled with no smoothing, fills the viewport edge to edge; altitude is time of day, so the valley sits in morning light, the rock band in golden hour and the summit snow in mauve dusk under a pale moon. A pixel-art hiker walks the trail as the visitor scrolls. Over that world the interface speaks only through RPG dialog boxes: deep plum ink plates with stepped pixel corners, carrying readable DOM text.

Density is low and deliberate. There is exactly one content surface at a time (the dialog), one navigation instrument (the altimeter rail of stops, folded into the dialog footer on narrow screens) and one name plate. Everything else is landscape. The canvas is decorative; every word of the CV lives in the DOM, in order, reachable by keyboard and screen reader.

The pixel grammar is shared between scene and UI: the scene's sprites carry a one-pixel dark outline, the UI's frames are drawn with hard zero-blur offsets in 4px "interface pixels", and icons are drawn on a 7×7 grid with crisp edges. The accent is the only colour the UI borrows from the world, and it warms with altitude from meadow-flower yellow to alpenglow pink.

**Key Characteristics:**
- Full-bleed canvas world, integer-scaled, `image-rendering: pixelated`, Bayer 4×4 ordered dither for every gradient.
- Altitude is time of day: sky, rock and snow ramps keyed from morning to dusk.
- UI as RPG dialog boxes: plum ink plates, stepped corners, no radius anywhere.
- One accent at a time, set per stop on `<html>` and interpolated as a registered `<color>` property.
- Three typefaces with fixed jobs: Pixelify Sans speaks, Silkscreen labels, Atkinson Hyperlegible Next informs.
- Motion moves in steps, not curves, and all decorative motion stops under reduced motion.

## Colors

A dark plum UI ink family sits over a fully painted landscape; a single warm accent travels from flower-yellow to alpenglow-pink as the hiker climbs.

### Primary
- **Trail Accent** (`--accent`; trailhead {colors.accent-trailhead} → summit {colors.accent-summit}): headings' accent lines, Silkscreen run-in labels ("Packed:", "Trail log:"), bullet squares, the primary button, active map pip and place name, icon-button hover, text selection and the focus ring. It is set per stop from an eight-step ramp (`#f2b63d, #f2b63d, #f4a94a, #f59f5c, #f3956c, #f18c7f, #ef8790, #ee8aa0`) and transitions over 600ms ease-out.

### Neutral
- **Plum Ink** (ink): the dialog box, the altimeter rail and the name plate; the base of every UI surface.
- **Raised Ink** (ink-raised): the dialog footer bar, the secondary button, the inner top highlight of each pixel frame, dashed dividers between roles, the map trail line.
- **Night Ink** (ink-deep): page background behind the canvas, the one-pixel outer frame of every box, contact-link plates, the pressed-edge of buttons, and text on accent fills.
- **Snow** (snow): primary text and headings.
- **Haze** (haze): secondary text (meta lines, tech lines, hints), map items at rest, inactive pips, scrollbar thumb.

### Scene palette (canvas only)
- **Scene Outline** (scene-outline): the one-pixel outline auto-drawn around every sprite.
- **Morning Sky** (sky-morning) → **Dusk Sky** (sky-dusk): top bands of the first and last sky keys; five keys (0, 0.32, 0.66, 0.88, 1 of altitude) interpolate morning, clear midday, golden hour, sunset and dusk.
- **Meadow** (meadow), **River** (river), **Alpenglow Snow** (alpenglow-snow): midpoints of the five-step terrain ramps (meadow, water, dusk snow). Terrain also uses pine, forest floor, scrub, gold and dusk rock ramps; flowers are pink, crimson, yellow, light pink and orange.

### Named Rules
**The One Accent Rule.** The UI owns exactly one chromatic colour at a time, and it is the current stop's accent. Never introduce a second UI hue; any other colour belongs to the painted world.

**The Altitude Is Time Rule.** Scene colour is a function of height, not decoration: new terrain or sky must key into the morning→dusk ramps, and the accent ramp must stay ordered from yellow (low) to pink (high).

## Typography

**Display Font:** Pixelify Sans (500, 600; with ui-sans-serif, system-ui)
**Body Font:** Atkinson Hyperlegible Next (400, 700; with ui-sans-serif, system-ui)
**Label Font:** Silkscreen (400; with ui-monospace)

**Character:** A pixel face for voice, a pixel caps face for instruments, and a hyperlegible humanist sans for everything a recruiter must actually read. The game type never carries paragraphs.

### Hierarchy
- **Display** (600, 2.25rem → 3rem from 40rem up, line-height 1): the trailhead h1, the name only.
- **Headline** (600, 1.875rem, 1.25): each stop's h2.
- **Title** (500, 1.25rem, 1.375): role titles within a stop; also the semibold 1.25rem tabular figures of the FitManager trail log.
- **Body** (400, 1rem, 1.6): all paragraphs, facts and bullets; bold 700 for organisation names. Measure is bounded by the dialog (≤ 29rem desktop, ≤ 40rem mobile).
- **Body small** (400, 0.875rem): meta lines (org · place · dates), tech lines, the navigation hint, all in haze.
- **Label** (Silkscreen 400, 0.75rem, renders as caps): buttons, run-in labels, fact terms, contact labels, the name plate, the accent role line under the h1.
- **Label small** (Silkscreen 400, 0.6875rem, tabular): elevations on the altimeter and the dialog footer readout ("Summit · 3,010 m · 8/8").

### Named Rules
**The Paragraphs Stay Legible Rule.** Any run of text longer than a phrase is set in Atkinson Hyperlegible Next. Pixelify Sans is for headings and place names; Silkscreen is for labels of five words or fewer.

**The Labels Follow, Never Precede Rule.** Silkscreen labels sit inline before their value or under a heading (the role line), never as a small caption stacked above a heading.

## Layout

The canvas is fixed full-bleed behind everything; a tall invisible scroll track (one snap anchor per stop, every 115svh, `scroll-snap-type: y proximity`) drives the climb. Arrow keys and the dialog's up/down buttons step stop to stop.

- **Desktop (from 70rem):** altimeter rail fixed left (1.5rem in, vertically centred), dialog fixed right (2rem in, vertically centred, `min(29rem, 36vw)` wide, max height `100svh - 7rem`), name plate top-left. The hiker stays in the clear middle band of the scene.
- **Below 70rem:** the rail disappears; the dialog docks to the bottom (0.75rem inset, max 40rem wide, max height `min(34rem, 61svh)`), and its footer readout opens the same stop list as a sheet inside the dialog.
- **Scene scaling:** the canvas picks the largest integer scale that keeps at least a 120×150 native view (minimum 2×) and never shows past the 480px-wide world.
- **Rhythm:** a 4px interface pixel (`--px`) sets frame thickness and press depth. Dialog padding 1.25rem (1.75rem from 40rem); content blocks step 0.75rem / 1rem / 1.25rem / 1.5rem; button and link gaps 0.6–0.75rem.

## Elevation & Depth

Depth is pixel-built, not lit. Every UI plate is drawn with hard zero-blur offset shadows that form a stepped one-pixel-of-4px frame: an inner raised-ink highlight on top, and night-ink offsets on all four sides that leave the corners notched. One soft ambient shadow lifts each plate off the busy landscape. Buttons carry a hard inner bottom edge that reads as a key; pressing moves them down 2px.

### Shadow Vocabulary
- **Stepped frame** (`inset 0 4px 0 0 ink-raised, 0 -4px 0 0 ink-deep, 0 4px 0 0 ink-deep, -4px 0 0 0 ink-deep, 4px 0 0 0 ink-deep`): every dialog-type plate (dialog, altimeter rail, name plate).
- **Plate lift** (`0 16px 28px -6px rgb(18 14 27 / 0.55)`): paired with the stepped frame only, to separate a plate from the scene.
- **Key edge** (`inset 0 -4px 0 0 ink-deep`; on the primary button, the accent darkened 35%): buttons.

### Named Rules
**The Stepped Corner Rule.** Hard zero-blur offset shadows are this world's native frame (the dialog box of a pixel RPG), not decoration. Use them only to draw the stepped frame and the key edge, always in 4px multiples, always in the ink family.

## Shapes

Square everywhere (0px radius). Corners are notched by the frame offsets, never rounded. Icons are 7×7 pixel glyphs rendered as merged SVG rects with `shape-rendering: crispEdges` (up, down, flag, mail, external). Bullets are 6px accent squares; map pips are 12px squares (hollow ahead, filled haze when passed, accent when current). Dividers between roles are 2px dashed raised ink. Sprites in the scene get a one-pixel dark outline automatically.

## Components

### Buttons
Chunky keys with a pressed edge, labelled in Silkscreen with a leading pixel icon.
- **Shape:** square (0px), 0.6rem × 0.95rem padding, 0.6rem icon gap, 4px inner bottom key edge.
- **Primary:** accent fill, night-ink text ("Start the climb"). Hover mixes 18% white into the accent.
- **Secondary:** raised-ink fill, snow text ("Skip to contact", "Walk back down"). Hover mixes 12% snow in.
- **Press:** translateY(2px) in `steps(2)` over 80ms; background eases 160ms. Transitions off under reduced motion.
- **Icon button:** 2.5rem square, ink fill, snow pixel chevron; hover fills with accent and turns the glyph night ink; disabled fades the glyph to 45% haze.

### Dialog Box (signature)
The single content surface. Plum ink plate with the stepped frame and plate lift; a scrolling body (thin haze scrollbar) holds one `<li>` per stop, with only the current stop visible and the rest screen-reader-only. A raised-ink footer, separated by a 4px night-ink rule, holds down-chevron, the place · elevation · n/8 readout (dotted underline, toggles the stop list), and up-chevron. A newly reached stop prints in top-to-bottom: clip-path reveal, 300ms, `steps(6, end)`; the first stop on arrival does not animate.

### Navigation (altimeter rail)
Stops listed summit-first like an altimeter: a 2px raised-ink trail line through square pips, right-aligned Silkscreen elevation, Pixelify place name. At rest haze; passed stops fill their pip; the current stop gets an accent pip and accent place name with `aria-current="step"`. Hover lifts text to snow. On narrow screens the same list opens inside the dialog from the footer readout and closes on Escape, returning focus.

### Contact Links
Night-ink plates in a vertical stack: accent pixel icon, Silkscreen label, haze detail right-aligned and truncating, lifting to snow on hover while the plate mixes 16% accent in. External links say they open a new tab to assistive tech.

### Name Plate
A small framed plate top-left: Silkscreen name, with "· Full-stack developer" in haze from 40rem up.

### Skip Link
Accent plate, Silkscreen label, hidden above the viewport until focused; jumps straight to the summit (contact).

## Do's and Don'ts

### Do:
- **Do** keep the scene at native low resolution, integer-scaled with smoothing off, and blend every gradient with the Bayer 4×4 ordered dither.
- **Do** key new scene colour to altitude on the morning→dusk ramps, and set the UI accent from the per-stop ramp (#f2b63d at the trailhead to #ee8aa0 at the summit).
- **Do** draw every UI plate with the stepped frame in 4px multiples and the ink family; corners stay square and notched.
- **Do** set paragraphs in Atkinson Hyperlegible Next at 1rem / 1.6 in snow on plum ink; keep secondary text in haze.
- **Do** move in steps: `steps()` timing for reveals and presses, sprite walk cycles advanced by distance walked, idle breathing and flag flutter on a 260ms tick.
- **Do** stop all decorative motion under `prefers-reduced-motion` (idle tick, stop reveal, button and link transitions, smooth scrolling to a stop).
- **Do** keep every word of content in the DOM; the canvas is `aria-hidden` decoration.
- **Do** draw icons on the 7×7 pixel grid as inline SVG with crisp edges.

### Don't:
- **Don't** round a corner anywhere; radius is 0.
- **Don't** add a second UI hue beside the current accent, or put accent behind long text.
- **Don't** blur or anti-alias scene art: no smoothed scaling, no soft gradients, no sub-pixel sprite positions.
- **Don't** set paragraphs or list items in Pixelify Sans or Silkscreen.
- **Don't** stack a small Silkscreen caption above a heading; labels run inline or follow.
- **Don't** publish a phone number anywhere on the site, and don't link or ship the CV file; contact is email, LinkedIn and GitHub only.
- **Don't** reach for "retro game menu" costume (CRT scanlines, insert-coin copy, score counters); the game is the trail, not a menu.
