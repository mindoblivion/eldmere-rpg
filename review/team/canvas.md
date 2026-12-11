# canvas — wave 5 note

## What I changed (`web/src/GameCanvas.tsx`)
- **Point pool.** `toScreen` used to return a new `{x,y}` on every call (thousands
  per frame). It now writes into a reused pool (`pt()`), reset once per frame.
  Each call still gets a distinct object, so no value is overwritten.
- **Building footprints cached.** `buildingTiles` (Set) and `buildingDepth` (Map)
  were rebuilt every frame; `footprintFor(zone)` builds them once per `zone.id`.
  Zone buildings never change at runtime, so this is safe.
- **Tile colours cached.** The three pre-lightened shades for each tile type are
  built once (`tileShade`), not a new colour string per visible tile per frame.
- **Reduce motion.** New `MOTION_REDUCED` flag read from `settings.reduceMotion`
  each frame. When on: tree sway, idle/walk bob and leg swing, pet bob, goal-arrow
  bob, rising damage numbers and night fireflies all stop (drawn at rest).

## What I changed (`web/src/settings.ts`, `web/src/components/SettingsModal.tsx`)
- Added `reduceMotion: boolean` to `GameSettings` (default false).
- `loadSettings` follows the phone's `prefers-reduced-motion` on first load; an
  explicit saved value wins.
- Display tab has an ON/OFF "Reduce Motion" row with the existing button style.

## Check
- `npx tsc --noEmit` passes. I did not run a build, a server or the browser.

## One thing blocking a Play Store release
- Still no fps or contrast number from a real Android phone. The allocation work
  is correct by inspection, but the 60 fps claim needs a device measurement.
