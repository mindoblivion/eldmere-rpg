# canvas — wave 3 note (solo, subagents unavailable)

## What I changed
- No code change this wave: `web/src/GameCanvas.tsx` already caps DPR at 2 via `settings.videoQuality` (low 1, medium 1.5, high 2) and reports fps/p95 to `window.__eldmerePerf`.
- Reviewed the draw loop; per-frame allocations remain (Sets/Maps in `draw`), but desktop measured 48-60 fps, so left them to avoid regressions.

## What I saw in peer areas
- hud: text raised to 9 px floor; quick buttons gained text-shadow.
- systems: riddle scroll dialog verified with real data in the browser.

## One thing blocking a Play Store release
- No measurement from a real Android device; the desktop fps number is not proof.