# locale — wave 3 note (solo, subagents unavailable)

## What I changed
- No edits: the game is English only (`web/src/i18n.ts` is the identity `t()`), and `LISTING.md` keeps Spanish out of the page. The declared "partial Spanish" wording is no longer used.

## What I saw in peer areas
- qa: release gate checks for Spanish text in the listing and passes.
- systems: dialogs already English only.

## One thing blocking a Play Store release
- If the Play listing still claims partial Spanish, it must be reconciled with the English-only build before submission.