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

## Slice 1 — band 1–10 Brindle families (canvas, 2026-12-28)

Changed `web/src/GameCanvas.tsx` only.

- The four new combat types used to fall through `drawMonster()` to the emoji
  fallback (🍡/🦋/🐗/🔥 text at 36*zoom), which looks flat and depends on the
  WebView emoji font. They now have procedural draw branches in
  `drawMonster()`:
  - `bramble_hare`: small tan hare with pink ears, cotton tail and shadow.
  - `lantern_moth`: flapping pale/amber wings, glowing eye spots, plus a
    warm `drawGlowPool` light under it (same helper as lit lamps).
  - `elite_brambleback`: legged bramble boar with bristles, ivory tusks and
    a larger silhouette (about 1.6x a band mob), clearly an elite.
  - `boss_hearth_wisp`: tall three-layer flame with white-hot core, ember
    eyes and floating sparks, a 34-unit glow pool, and a slower hover.
- Name labels: `elite_brambleback` and `boss_hearth_wisp` now get a name
  label like NPCs (gold for the wisp, amber for the elite), and the combat
  level line moves down 24*zoom so the two never collide.
- Nodes: copper_rock, tin_rock and willow_tree were already handled by
  `drawNature()` (palette + weep shape); no change needed.
- Perf: only scalar math, paths and one radial gradient per visible glowing
  mob (at most 3 moths + the wisp); no arrays/objects allocated per frame,
  static ground cache untouched, no new PNG assets (art budget same).

Checks: `npx tsc --noEmit` exits 0. Not viewed in a live browser this pass
(siblings were mid-edit), so a 860x400 look at Brindle with the wisp summoned
is still worth one screenshot on the next pass.
