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

## Wave P2 — Slice 1 copy and counts (locale, 2026-12-28)

- README.md: 293 -> 298 items; 8 story + 13 -> 17 side quests (21 -> 25 quests,
  40 oath points unchanged); added the Slice 1 sentence: Brindle band 1–10
  outskirts, Bronze/Iron anvil gear and tools (+5%/+10% bonus yield),
  four loop-teaching side quests (0 Oath Points), Hearth Wisp Offering mini-
  boss (not a Boss Codex boss), Works tab.
- LISTING.md: story bullet "thirteen side quests (21 quests)" -> "seventeen
  side quests (25 quests in all)"; two new bullets (Brindle band 1–10 + forge
  and tools + four side quests; Offerings summon the Hearth Wisp mini-boss,
  already marked as not a Boss Codex boss); "The world" line 293 -> 298 items,
  13 -> 17 side quests, 21 -> 25 quests, 40 oath points unchanged.
- store-assets/generate_store_promo.py: village caption "21 quests" ->
  "25 quests"; 3/13 defeated and thirteen Codex bosses stay true.
- Copy guard: new quest/NPC/item text has no copied names and no false claims
  (word-boundary scan; "summoned" only looked like "MMO" in a substring grep).
- `npm run test:release` passes on this tree (counts 16/298/8/7/8 and
  25 total, 8 main, 17 side, 40 qp, 13 Boss Codex, 28 lore codex).
- LootUI.tsx / CharacterSheet.tsx need no change: generic item cards and
  sprites render the 5 new items (longest new name "Hearth Wisp Offering" is
  shorter than existing bow names). i18n.ts stays the English identity.
- Not run: promo images were not regenerated (script needs PIL, absent here);
  the captions in the script are updated for the next run on a machine with PIL.
