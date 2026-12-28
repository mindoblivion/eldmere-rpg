# balance — wave 3 note (solo, subagents unavailable)

## What I changed
- `web/src/progressionEngine.ts`: shortened every boss tip to fit one row at 9 px on a 640-wide phone (Grimjaw 43, Malakor 35, Embermaw 42, TzTok-Jad 41, Magmaw 34 chars).
- `web/tests/balance.ts`: added `boss tip fits one row` assertion (tips <= 60 chars) for each story boss.

## What I saw in peer areas
- hud: quick-action row already scrolls at 640; 6.5 px labels remained and were raised to 9 px.
- canvas: DPR already capped at 2 via settings.videoQuality; no new perf work this wave.

## One thing blocking a Play Store release
- Boss tips are now short, but no real-device frame budget exists; the 48 fps desktop number is not an Android number.
# balance — Heartwood wave P1 note (2026-12-28)

## What I changed
- NEW `web/src/quality.ts` (Slice 0 Foundations, PLAN.md §3.3): pure quality
  rules for crafted gear. `qualityOdds(reqLevel, skillLevel)` prints
  Plain/Fine/Masterwork % (80/18/2 at req, 45/42/13 at req+20, linear between,
  clamped, always summing to 100). `qualityMultiplier` pins +8%/+16% stats and
  +15%/+50% value. Pity: 10 crafts without Fine+ guarantee the next,
  `applyCraftToPity` / `pityGuaranteed` / `pityText`. `rollQuality(odds, 0..1,
  guaranteedFine)` is deterministic so the printed odds are testable.
- `web/tests/balance.ts`: added a quality block (anchors, 100% sum and
  monotonicity over 99x99 req/skill pairs, bad input, multipliers, pity walk,
  roll boundaries and guaranteed fine).

## What I saw in peer areas
- No gameplay effect or save field is wired yet: odds and multipliers are
  numbers only, as the plan asks. Masterwork's bonus affix (§2.4) has no affix
  pool to draw from yet, so Slice 0 must not print an affix.
- `web/src/loops.ts` may import `qualityOdds` and `pityText` from `./quality`
  when systems wires recipe cards.

## One thing blocking a Play Store release
- Unchanged: no real-device frame budget or daylight readability verdict
  exists; desktop and headless numbers are not an Android verdict.

## Wave P2 (2026-12-28) — Slice 1 balance checks

- Added a Slice 1 block to `web/tests/balance.ts`: band 1–10 mobs (levels,
  soft normals, elite HP 30–60 and above every normal, Hearth Wisp hp 45–80
  and not a Codex boss, real drops), Forge tiers (T1 bronze Smithing 5–10,
  T2 iron 15–17 with min 15, full T1 set 7 bars ≤ 8, T2 weapon 2 iron bars,
  xp 1–80, real items, iron out-hits bronze sword), tools as gear (5%/10%
  yield bonus printed on the item cards, iron needs a higher level), and the
  offering (3 real ingredients, each obtainable in Brindle: cooked chicken,
  lantern moth wing from a Brindle moth, hearth vessel from 2 oak logs and a
  Brindle oak). INFO line records the G1 fact.
- Fixed a real failure this surfaced: the new `boss_hearth_wisp` had no boss
  advice, so the one-row tip check failed at 74 chars. Added a short
  `BOSS_ADVICE` entry in `web/src/progressionEngine.ts` (advised 8, 44-char
  tip). Not a Codex boss, so no Codex count moves.
- `tests/balance.ts`: 128 PASS, exit 0. Typecheck (app + tests) clean.
- Open concern for the head dev: `iron_scimitar` (and iron plate) still have
  `levelRequirement: 1` in items.ts, and Old Brambleback drops one iron bar
  at 25%. A lucky low-level hero can wear/wield T2 gear before Combat 15.
  The plan says T2 = Combat 15; consider adding a combat-level requirement
  or lowering the elite's iron bar chance in a later pass.
- Did not edit `tests/first-hour.ts` or `tests/first-ten-minutes.ts`; the
  probe values I know of (upgrade ladder, combat-10 timing) do not depend on
  the new mobs because they are not on the tutorial or story route.
