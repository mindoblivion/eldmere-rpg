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

# qa — wave 7 note (Slice 1, 2026-12-28)

## What I changed
- `web/tests/slice1.ts` (new): 69 checks for the Slice 1 data and real engine
  paths — band 1–10 mobs and Brindle entities/tiles, Forge T1–T2 smithing,
  Hearth Vessel, tool yield bonus, the offering craft → summon → real tick
  combat → Ember trophy loop (twice), `player.offering` save round trip /
  corrupt sanitize / old-save default, and the Q1–Q4 quest chain on one hero.
- `web/package.json`: added `test:slice1`, put in `test:all` after
  `test:works-data`.
- `web/tests/works-data.ts`: counts now include SMITHING_RECIPES and
  OFFERING_RECIPES (Forge 12, Grove 16, Hearth 17); Willow Logs gap removed
  (Brindle now has a willow tree); bronze bar accepts the Old Brambleback drop.
- `web/tests/playthrough.ts`: 8 main + 17 side = 25 quests.
- `web/tests/combat-save-loot-progression.ts`: 8 + 17, and the four loop
  quests are allowed qp 0 on purpose (others stay qp 1).
- `web/tests/sideways-wisps.ts`: listing quest count now reads
  `STORY_QUESTS.length` instead of a hardcoded 21.

## Output (tail)
- `test:slice1`: 67 PASS, 2 FAIL — both are NEW zone-entity tile clashes in
  `web/src/data/zones.ts` (qa cannot edit src):
  - `bramble_hare_1` (15,28) and `elite_brambleback_1` (10,28) stand on the
    south town wall (`WALL_STONE`, blocked). Free GRASS right below: (15,29)
    and (10,29).
  - `rock_tin_brindle_2` (33,4) and `tree_willow_brindle` (34,3) are in the
    river (`WATER`). Free GRASS nearby: (32,4) and (32,3) / (31,3).
- `npm test`, `test:plan-guards`, `test:works-data`, `test:save`,
  `test:combat`, `test:first-ten`, `test:first-minute`, `test:first-hour`,
  `test:walk`, `test:audit`, `test:daily-town`, `test:hearth`, `test:guard`
  pass. `tsc -p tsconfig.test.json` clean.
- Pending other owners:
  - `test:balance` fails: `boss tip fits one row: boss_hearth_wisp (74 chars)`
    because Q4 makes the summoned wisp a quest boss and BOSS_ADVICE has no
    entry. Needs a ≤60-char tip in progressionEngine (balance owner) or a
    skip for non-Codex mini-bosses.
  - `test:release` + `test:sideways-wisps` fail only on docs counts until
    locale updates LISTING.md / README.md / generate_store_promo.py:
    298 items, 25 quests, 17 side quests (8 story), 40 oath points, 28 codex
    entries, 13 Boss Codex bosses unchanged.

## What I saw in peer areas
- offerings.ts + engine hooks compile; real combat path kills the wisp and
  drops the Ember on the ground (pickupGroundItem). Second summon replaces the
  first entity and drops a second Ember.
- Q3 keepItem works; Q2 giveOnStart gives both tools; completion consumes
  other item objectives as before.

## One thing blocking a Play Store release
- Unchanged: no real-phone run; plus the two blocked/water entity tiles above
  must be moved before Slice 1 is done.
