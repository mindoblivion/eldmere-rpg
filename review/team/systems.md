# systems — wave 3 note (solo, subagents unavailable)

## What I changed
- **Save hardening (`GameApp.tsx`).** The save effect now also listens for `document:freeze` (the non-standard Android WebView lifecycle event) and `window:blur`. The blur save is throttled to one every 2 seconds; `visibilitychange` (hidden) and `pagehide` keep their old behaviour. All listeners have matching cleanup.
- **Checked `saveGameState` (`engine.ts`).** It writes synchronously with `localStorage.setItem`, returns `void`, and already wraps the whole body in `try/catch`, so it cannot throw to a caller. No edit needed.
- No Dialogs edits this wave: `web/src/Dialogs.tsx` already uses a 9 px text floor and a consistent dark-brown/gold theme; the riddle scroll dialog renders riddle text, hint, target area and search button (verified in the browser).
- Tutorial objective lines in `Hud.tsx` already name the exact next action and target.

## What I saw in peer areas
- hud: contrast improved with text-shadow on quick buttons.
- balance: boss tips now fit one row.

## One thing blocking a Play Store release
- No human has seen the Act 5, endgame or riddle screens on a real phone; only the riddle dialog was checked in a browser. The new freeze/blur saves are build-clean but not yet tried on a real device.

## Verification
- `cd web && npx tsc --noEmit` → exit 0. No build, server or browser run, per the brief.
## systems — wave P1 note (Slice 0 Foundations, 2026-12-28)

## What I changed
- **New `web/src/loops.ts` (Crafting Ledger view-model, pure):** derives the
  three loops from real data — Forge (`SMELTING_CONFIG` + the anvil Bronze
  dagger from `tick.ts`), Grove (`CRAFTING_RECIPES`, `FLETCHING_RECIPES`,
  `WORKBENCH_PLANK_RECIPES`), Hearth (`COOKING_CONFIG`, `HERBLORE_RECIPES`).
  Exports: `LoopId`, `LedgerIngredient`, `LedgerRecipe`, `LedgerSkill`,
  `LedgerLoop`, `CraftingLedgerView`, `RAW_RECIPES`,
  `craftingLedgerViewModel(state)`.
  Each card prints owned/needed (inventory + bank), skill and level, XP,
  output, ingredient sources derived from real `ZONES` entities, shop stock,
  `SEED_HARVEST` crops, `COMBAT_NPCS` always/rare drops, or the recipe that
  makes it ("Made with Smelt Bronze bar (Smithing 1)"); otherwise "No known
  source". Cooking burn chance is the same formula `tick.ts` runs. Quality
  odds come from `qualityOdds(reqLevel, currentLevel)` for worn gear only
  (not bars, food, or ammo). Next unlock per skill lists the next recipe,
  node or fishing catch; the guide line comes from `SKILL_GUIDE`.
- **`web/src/Dialogs.tsx`:** new journal tab key `"works"` ("⚒️ Works") in
  `QuestJournalDialog` — tab unions, tab row (after Hearth), and the tab body
  (three loop sections, skill lines, recipe cards with locked ones greyed,
  then a "Drop tables" section from `dropTables()` with true chance %, qty
  range, always-drops, no pity claims). Tab buttons padding 6x10 so the 8
  tabs wrap cleanly; text floor is 9 px.

## What I saw in peer areas
- `quality.ts` and `dropTables.ts` were not on disk during this pass; my
  typecheck fails only on those two imports (contract imports, no stubs).
- No save shape change. No commit, no build, no server.

## One thing blocking a Play Store release
- The Works tab is type-checked only; nobody has looked at it on a 640x360
  landscape screen yet, and the tab row now holds 8 tabs.

## Wave P2 — Slice 1 systems (2026-12-28)

- New `web/src/offerings.ts` (pure): `OFFERINGS` (hearth_wisp at shrine_brindle,
  coords from LANTERN_SHRINES), `OFFERING_RANGE = 3`, `OFFERING_RULES`,
  `OfferingState` + `defaultOfferingState` / `sanitizeOfferingState`
  (tolerant; unknown keys ride through, dangerous keys dropped),
  `toolYieldChance`, `canSummonCheck` (accepts GameState or a small actor),
  `recordSummon` / `recordDefeat`, `offeringSummary`.
- `web/src/engine.ts`: add-only `player.offering` field (save, load, initial
  state, `ensureStoryState` sanitizer, KNOWN_SAVE_FIELDS). New
  `craftSmithingRecipe` (SMITHING_RECIPES, needs Hammer + level),
  `craftOffering` (OFFERING_RECIPES), `useOfferingAtShrine` (consumes one
  offering, clears any earlier summon, spawns `boss_hearth_wisp` at a free tile
  beside the shrine). `handleNpcDeath` records the wisp defeat and sets
  respawnTicks 999999 so a summon never respawns.
- `web/src/tick.ts`: gather rolls now add the printed tool bonus yield
  (bronze 5% / iron 10%) from TOOL_YIELD_BONUS, with a chat line. Tutorial and
  anvil bronze-dagger flow unchanged.
- `web/src/loops.ts`: Forge loop gains SMITHING_RECIPES cards (anvil + tool
  bonus printed in the note); Hearth loop gains OFFERING_RECIPES cards.
- `web/src/Dialogs.tsx` Works tab: Smith / Craft offering buttons on the new
  cards, plus an Offerings panel with rules, status and the "Call the Hearth
  Wisp" button (disabled with the truthful reason when not allowed).
- Probed headless: craft offering -> check ok near shrine -> summon spawns
  wisp (60 HP, no respawn) and consumes the offering; far from shrine reports
  the real reason. `npx tsc --noEmit` clean.
