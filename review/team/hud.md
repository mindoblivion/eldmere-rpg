# hud — wave 5 note (swarm)

## What I changed (`web/src/Hud.tsx` only)
- **44x44 px tap targets on phones.** The quick-action row and the bottom tab
  row now carry a `hud-touch` / `hud-touch-tabs` class when `short` or `compact`.
  A transparent `::after` overlay gives every button a 44 px tall hit area.
  The buttons keep their visible size. The quick-action row keeps its width
  (`calc(100vw - 140px)`), so the 860x400 one-row fit (718/718 px) does not
  change; only the row height grows, and it is 44 px so the overlay is not
  clipped by the row's `overflow-x: auto`.
- **Bottom tabs.** `minWidth: 44` when `short` (was 26), so each tab is 44 wide
  too. Tab bar `minHeight: 48` and `alignItems: center`, so the 44 px overlay
  fits inside the scroll box. Icons stay 13 px.
- **"More" drawer.** The 7 secondary actions now stack in a column with 44 px
  rows, full width, left-aligned. The panel has `maxHeight: calc(100vh - 72px)`
  and `overflow-y: auto`, so it stays reachable on a 640x360 screen. Outside
  click and Escape still close it.
- **Text floor.** Removed the last `7.5` and `6.5` sizes in the quick actions and
  tab labels; every HUD label is now 9 px or more.

## Checks
- `cd web && npx tsc --noEmit` passes. I did not run the build or start a
  server (the head dev runs the visual pass).

## What I did not check
- Visual fit at 860x400 and 640x360 in a browser. The 44 px row height and the
  44 px tab width need one look there; a real phone is still the true test.

## One thing blocking a Play Store release
- Touch targets are now the right size, but daylight contrast and thumb reach
  still need a real Android phone.

# hud — Heartwood Slice 0 note (2026-12-28)

## What I changed (`web/src/Hud.tsx` only)
- `journalInitialTab` state type now includes `"works"`.
- **Works button** added to the "More" drawer (after Hearth) and to the wide
  desktop inline row (before Craft). Label `⚒️ Works`, same style as the
  neighbouring journal buttons (bg `#263B30`, border `#7D9684`, text
  `#E0A458`, 9.5 px in the drawer / 9 px inline, minHeight 44 px in the drawer).
  It calls `setJournalInitialTab("works")` then opens the journal.
- **Next unlock hint** lives in the Works button tooltip: "Closest level-up:
  <Skill> <level> (<n> XP to <level+1>)", taken from the live save skills
  (fewest XP left to next level, 99s skipped). No import from `loops.ts`.
- The full 13-tab quick-action row is untouched, so the 860x400 one-row fit
  stays as it was.

## Landscape fit (reasoned from the layout code, not viewed in a browser)
- 860x400 and 640x360 are `short`, so the entry is one 44 px row inside the
  More drawer. The drawer is a single column with `maxHeight: calc(100vh - 72px)`
  and `overflow-y: auto`; one more row scrolls, it cannot overlap the world
  HUD or another control. It sits on the right side, in thumb reach.
- Text is 9.5 px in the drawer (above the 9 px floor). No new CSS files.

## Checks
- `cd web && npx tsc --noEmit`: zero errors in Hud.tsx. The only error was
  `Dialogs.tsx: Cannot find module './dropTables'` — systems' and locale's
  files were still in flight at that moment.
- Not run: build, dev server, browser. A real look at 860x400 / 640x360 is
  still needed once the Works tab itself lands.

## One thing blocking a Play Store release
- Unchanged: daylight contrast and thumb reach on a real mid-range Android
  phone, now also for the new Works tab at 640x360.

## Wave P2 (Slice 1) — 2026-12-28

Checked the shipped landscape shapes in the live browser (dev server 3003,
same origin save; Smithing 15 injected through an init script so the Smith
buttons show).

Measured at **640x360** (Works tab open in Brindle):
- Dialog 440x317 at x=100, y=22; bottom 338 of 360. No page or scroller
  horizontal overflow (scroller 426/426, doc 640).
- Journal tab row: 8 tabs, 2 rows of 104 px, no tab cut, no tab text clipped.
- No text under 9 px, no clipped text elements, no dialog button under 32 px.
- 6 "⚒️ Smith" buttons (64x36, 9.5 px), 1 "🕯️ Craft offering" (98x36),
  1 "🔥 Call the Hearth Wisp" (140x36, 10 px). All inside the scroller
  (right 260 of 538), none cut off. Offerings panel prints rules + summary.
- Quests tab: all 4 new Town Guard quests present, 25 total; no clipped
  titles, no tiny text, no horizontal overflow.

Measured at **860x400**: dialog 440x352 at x=210, y=24; tab row clean; no
tiny/clipped/overflow/small buttons. HUD is in `short` mode at both sizes,
so Works is reached from the More drawer (44 px row) and the quick-row
Works button only shows on taller screens (unchanged).

Note (Dialogs owner, not edited): the Works scroll body is 9,285 px tall
at 640x360 inside a 144 px viewport (179 px at 860x400). Nothing clips, but
it is a long scroll to reach Offerings; a loop jump row (Forge/Grove/Hearth/
Offerings) would help on a phone.

Changed in Hud.tsx: Works tooltip now also mentions bronze/iron forge gear
and shrine offerings. No other HUD or Chatbox change was needed.
