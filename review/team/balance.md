# balance — wave 3 note (solo, subagents unavailable)

## What I changed
- `web/src/progressionEngine.ts`: shortened every boss tip to fit one row at 9 px on a 640-wide phone (Grimjaw 43, Malakor 35, Embermaw 42, TzTok-Jad 41, Magmaw 34 chars).
- `web/tests/balance.ts`: added `boss tip fits one row` assertion (tips <= 60 chars) for each story boss.

## What I saw in peer areas
- hud: quick-action row already scrolls at 640; 6.5 px labels remained and were raised to 9 px.
- canvas: DPR already capped at 2 via settings.videoQuality; no new perf work this wave.

## One thing blocking a Play Store release
- Boss tips are now short, but no real-device frame budget exists; the 48 fps desktop number is not an Android number.