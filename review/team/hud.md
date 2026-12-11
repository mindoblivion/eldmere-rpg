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
