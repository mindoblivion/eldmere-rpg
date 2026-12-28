# locale — wave 3 note (solo, subagents unavailable)

## What I changed
- No edits: the game is English only (`web/src/i18n.ts` is the identity `t()`), and `LISTING.md` keeps Spanish out of the page. The declared "partial Spanish" wording is no longer used.

## What I saw in peer areas
- qa: release gate checks for Spanish text in the listing and passes.
- systems: dialogs already English only.

## One thing blocking a Play Store release
- If the Play listing still claims partial Spanish, it must be reconciled with the English-only build before submission.
## Wave P1, Slice 0 Foundations — 2026-12-28

### What I changed
- NEW `web/src/dropTables.ts`: pure, read-only loot-table view model from
  `COMBAT_NPCS` + `ITEMS`. Contract: `dropTables(): DropTableEntry[]`,
  plus `dropChanceLabel()` and `dropQtyLabel()`.
  36 NPCs (bosses included), 136 drop rows, 0 mismatches against the source
  tables. Sorted by combat level then name; unknown item ids stay raw.
  No pity is printed or implied — the data has none yet. No save, no i18n
  change (English only, `t()` stays identity).

### What I saw in peer areas
- Checked only my own module; systems will render it in the journal Works
  tab. One low drop exists today: goblin bronze_scimitar at 0.78%.

### Worth checking
- When pity counters arrive (Slice 1 boss mats, Slice 4 cosmetics), extend
  `DropTableEntry` with an optional printed pity field; do not fake it now.
