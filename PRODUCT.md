# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Tailwind CSS (pinned by the user). Delegated details: Vite as the build tool, Tailwind v4 via its Vite plugin, a hand-written canvas renderer for the pixel-art scene (no game engine).

## Users

Tech recruiters and engineering hiring leads in Australia (primarily Perth, WA) looking for a full-stack C#/.NET + React developer. They arrive from a CV, LinkedIn or a job application and need to judge fit in a minute or two. The climb is the hook; every stop must still be scannable in seconds.

## Product Purpose

A personal portfolio for Matias Sauan, software developer from Rosario, Argentina, now based in Perth, WA. Visitors climb a pixel-art mountain trail with a pixel-art Matias; each stop on the trail shows one part of his story (profile, roles, project, skills, contact). Success: a hiring lead reaches the summit (contact) knowing what Matias builds, with what stack, and how to reach him.

## Positioning

The portfolio is itself a small, carefully built front-end piece: a scroll-driven, keyboard-accessible climb drawn in pixel art, made by someone who hikes. Its content is strictly his real CV.

## Operating Context

Visitors read on desktop at work and on phones between tasks. Navigation: scrolling climbs the trail; arrow keys and next/previous controls step stop to stop. Contact happens by email, LinkedIn or GitHub.

## Capabilities and Constraints

- Content source: `Matias Sauan — CV.docx` (user's Downloads). Every fact on the site must match it; nothing is invented.
- Public contact: email (matiassauandev@gmail.com), LinkedIn (linkedin.com/in/matias-sauan), GitHub (github.com/matzon1). The phone number stays off the site.
- The CV file itself is not published (it carries the phone number).
- FitManager links: live app https://sauan-fitmanager.duckdns.org/ and repo https://github.com/matzon1/FitManager (supplied by Matias).
- Hospitality work (Perth, 2023–2025) appears as one short stop.

## Brand Commitments

- Pixel art, mountain hiking, a trail climbed step by step, a pixel-art character of Matias drawn from his photo (dark hair, moustache, navy shell jacket, black backpack straps and hip belt, olive trekking pants).
- Mood references supplied by the user: a daytime alpine valley (green meadow, winding grey-blue river, pink/red/yellow wildflowers, snowy peaks, dithered sky) and a dusk range (mauve-pink palette, dark pine silhouettes, pale moon, dithered sky).

## Evidence on Hand

- CV text (roles, dates, metrics: 20 REST endpoints, 27 xUnit tests, 51 merged pull requests, .NET 8 → .NET 10 upgrade).
- Photo of Matias hiking in snow (reference for the character only; not shown on the site).
- No testimonials or screenshots of FitManager, and no project URLs beyond the two supplied. Do not fabricate them.

## Product Principles

1. The game never hides the CV: every stop is readable text, reachable by keyboard and screen reader.
2. Facts only, in Matias's plain first-person voice.
3. Fast to scan: a recruiter can jump straight to any stop or to contact.
4. Craft is the proof: the scene, motion and code quality are part of the pitch.

## Accessibility & Inclusion

WCAG 2.2 AA for text contrast and keyboard use; honors `prefers-reduced-motion`; the canvas is decorative and all content lives in the DOM.
