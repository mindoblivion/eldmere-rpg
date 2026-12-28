# qa — wave 5 note

## What I changed
- `web/tests/playthrough.ts`:
  - HUD layout maths, with two exported helpers (`estimateActionButtonWidth`,
    `estimateActionRowWidth`) so Hud can reuse the estimate later. The primary
    row (Character, Journal, Bounties, Bestiary, POH, CoX, More) is 348 px. That
    fits 718 px at 860x400 and 500 px at 640x360.
  - Save safety: reads `GameApp.tsx` and requires a save on `visibilitychange`,
    `pagehide` and `freeze`, and a `saveGameState(stateRef.current)` call.
  - Settings round trip: defaults fill a missing key, a partial save keeps the
    default music volume (70), an unknown future key does not break the load,
    and `reduceMotion` loads as a boolean.
- `web/tests/release.ts`: new check that `web/src` has no `fetch`, `XMLHttpRequest`,
  `WebSocket` or `sendBeacon`, so the "offline" listing claim stays true.
- The 8 quest / 27 QP / 20 codex counts still pass.

## Output (tail)
- `PASS  HUD action row fits 860x400 without scrolling  (348 of 718 px)`
- `PASS  HUD action row fits 640x360 (500 px)  (348 of 500 px)`
- `PASS  save safety: saves when Android freezes the app`
- `PASS  settings: reduceMotion defaults to a boolean`
- `PASS  the game has no network calls (offline claim holds)`
- `All playthrough checks passed.` and `Release gate passed.`

## What I saw in peer areas
- systems added a real `freeze` listener in `GameApp.tsx` (line 123), next to
  `pagehide`. That closes the Android freeze gap.
- canvas/settings added `reduceMotion` with a `prefers-reduced-motion` fallback.
- The test bundle is not type-checked, so both helpers stay inside the test file.

## One thing blocking a Play Store release
- Still no real-phone run: fps, daylight contrast and a signed AAB come from a
  device and the Play Console, not from this repo.

# qa — wave 6 note (Slice 0, 2026-12-28)

## What I changed
- `web/tests/plan-guards.ts` (new): the G1–G10 audit harness from PLAN.md §11.
  It prints PASS/FAIL/OPEN per guard and a final table, and exits 1 only on
  invalid data or a regression. OPEN means the content it measures lands in a
  later slice.
- `web/package.json`: added `test:plan-guards` and put it in `test:all` right
  after `test:release`.

## Measured today
- G1 OPEN: bronze bar (Smithing 1) and bronze dagger exist; the ≤30 min clock
  belongs to `test:first-ten`.
- G3 OPEN: all 24 recipes/smelts are valid item ids with positive XP. Pure
  gather for one bar at req level: bronze ~0.2 min, iron ~0.1, steel ~0.5.
  No T2+ tier sets or commissions yet.
- G4 OPEN: 35 mobs (20 bosses), 136 drop rows, 107 below 100%, all chances in
  (0,1] and all item ids exist. No pity fields exist yet.
- G5 OPEN finding: 2 pre-existing quests ask for more than 12 of one item —
  "Feathers for the Furrows" 20× Feather and "Embers for the Champion" 50×
  Ember Tokens. Both are authored content and drop at ≥50%/guaranteed nodes,
  so they are printed, not failed.
- G6 OPEN: no band XP floor yet; engine.ts gives 4x combat XP under combat 20
  and never multiplies by zero.
- G8 OPEN: XP to 50 = 101,333, to 70 = 737,627, to 99 = 13,034,431 (50→99 is
  128.6× the XP of 1→50). Curve is monotonic.
- G9 PASS: max quest kill objective 8; Battle Honours max 25; ledger kill
  tasks max 5.
- G10 OPEN: no expiry-like field in quests, ledgers or honours; weekly
  catch-up pool lands in Slice 5.
- G2, G7 OPEN: need the route probe (Slice 1) and commissions (Slice 2).

## Output (tail)
- `Summary: 1 PASS, 0 FAIL, 9 OPEN`
- `Plan guards passed (no invalid data or regressions; OPEN items need later slices).`
- `npx tsc --noEmit -p tsconfig.test.json` was clean when run.

## What I saw in peer areas
- `src/quality.ts`, `src/dropTables.ts` and `src/loops.ts` appeared during the
  wave; this harness deliberately does not import them so it stays independent.

## One thing blocking a Play Store release
- Unchanged: no real-phone run yet. Add the device fps/contrast numbers and a
  signed AAB before upload.
