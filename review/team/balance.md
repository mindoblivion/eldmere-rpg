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
