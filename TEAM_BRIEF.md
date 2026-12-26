# Eldmere team brief — one game, one bar

Read this before any work. It is the shared picture of what the game is becoming.

## The goal

Eldmere: The Ninth Oath is a pocket RPG for phones. The target is a **top-tier
offline RPG that can ship on Google Play**, not a prototype. Judge every change
against a mid-range Android phone, not a desktop browser.

## The real build: what ships

- `app/` is a native Android wrapper. It loads `web/dist` into a WebView.
- `applicationId com.phatass.eldmere`, minSdk 24, targetSdk 36, version 1.1.0 (local default 103; CI builds at floor 104 — see `RELEASE.md`).
- The activity is **landscape-locked**: `android:screenOrientation="landscape"`.
- So the shipping view is landscape: about **860x400** on a modern phone and
  **640x360** on a small one. Portrait work still matters only if we unlock
  rotation later. Design for landscape first.
- Release builds are signed from CI secrets and minified. No accounts, no
  network calls, saves stay on the device.

## The bar for "top RPG on the Play Store"

1. **Readable at arm's length.** Text at 5 inch / 860x400 landscape must be legible.
   Small gold labels on dark brown are the current weak spot.
2. **Thumb-first.** The left thumb holds the joystick, the right thumb taps tabs.
   No control may sit under another control, at 640x360 or at 860x400.
3. **60 fps.** One canvas, no per-frame allocations in hot loops, capped DPR.
4. **First ten minutes sell the game.** A new player must feel progress, danger
   and a clear next step without reading a wiki.
5. **Never lose a save.** Export/import, backup, and a versioned save format.
6. **No dead ends.** Every quest, clue and dialog has a reachable next state.
7. **The listing stays true.** Single-player, offline, no ads, English only.
   Never claim multiplayer, cloud saves, or Spanish.

## What the team changed in wave 1 (the share)

- **balance**: boss tips now read the real stat block from `COMBAT_NPCS`. Only
  advice text is local. Advised levels: Grimjaw 40/45, Magmaw 45/100,
  Malakor 22, Embermaw 50/60. `tests/balance.ts` fails if a tip exceeds a boss.
- **hud**: 320 px collisions fixed (objective bar, tab row, drawer, options).
  The post-story line truncates. The chat moves above the tab bar on narrow
  screens. The endgame line reads `storyComplete` + `nextEndgameGoal`.
- **canvas**: labels no longer stack. A label that overlaps one already drawn
  climbs one line, clamped to y >= 8. Humanoid figures, trees, rocks stay.
- **systems**: riddle steps that name an NPC need the hero within 2 tiles
  (`isAtClueTarget`). Also found that the clue data says `clueText` while the
  code read `riddleText`, so riddles rendered empty text. Both fixed.
- **locale**: superseded — Spanish was removed and the game is English only
  (`i18n.ts` is the identity; old `"es"` saves load as English).
- **qa**: 26 checks added: 8 story quests, 27 OP, 20 codex entries, clue tiles
  inside their zone, endgame clamping, boss stat blocks at combat 150 or lower.
- **head dev**: clicking a riddle target NPC now really solves the step; the
  320 px chat no longer sits on the joystick; duplicate endgame code and a
  dead clue function removed.

## What is still weak (agreed open items)

- ~~Nothing tested at landscape size~~. Now checked at 860x400 and 640x360.
  The action row no longer wraps over the world, and its text is 9 px there.
  The bottom tab row still clips its last tab at 640 wide (it scrolls).
- HUD text is small (7 px) and the palette is low contrast in daylight.
- The riddle scroll dialog was opened in the browser with a real scroll; the riddle text, hint, target area and search button all render.
- The endgame oath line and the journal "Oaths Beyond the Story" need a
  finished save.
- The listing documents counts that must keep matching the data.

## Working rules

- One owner per file. `storyEngine.ts` is head-dev only this round.
- Do not commit. Do not run `npm install`. Do not start a server. Do not open
  the browser; the head dev runs the visual pass.
- Commands: `cd web && npx tsc --noEmit`, `npm run build`, `npm test`,
  `npm run test:balance`.
- Leave a share note at `review/team/<your-name>.md`: what you changed, what
  you saw in your peer's area, and the one thing you think blocks a Play Store
  release. That note is how the rest of the team hears you.

## Cross-review map for round 2

| specialist | reads the work of | focus |
|---|---|---|
| balance | canvas, hud | does the fight pacing match what the screen can show? |
| hud | systems | landscape 860x400 and 640x360, dialogs over the HUD |
| canvas | hud | drawing cost and legibility under the HUD |
| systems | balance | the first ten minutes: quests, hints, rewards |
| locale | qa | English text fit in landscape, no untranslated dead ends |
| qa | locale | release checks: saves, placeholders, counts |
