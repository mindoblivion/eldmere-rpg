# qa — wave 3 note (solo, subagents unavailable)

## What I changed
- No test edits this wave; `npm test`, `npm run test:balance`, `npm run test:release` all pass after the Hud and progressionEngine edits.
- Counts stay in sync: 8 quests, 20 codex entries, 27 QP (verified by release gate and playthrough).

## What I saw in peer areas
- balance: new `boss tip fits one row` assertion passes for all four story bosses.
- hud: 9 px text floor now covers all labels.

## One thing blocking a Play Store release
- No layout-math unit test for the HUD row at 860/640; the check is still visual only.