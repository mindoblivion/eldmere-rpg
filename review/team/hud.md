# hud — wave 3 note (solo, subagents unavailable)

## What I changed
- `web/src/Hud.tsx`: raised all remaining 6.5 px labels to 9 px (OBJECTIVE label, spell desc, sigil level/desc, quest rows, music track area).
- Added `text-shadow` to `.hud-quick-actions > button` for contrast on phone screens in daylight.
- Quick-action row keeps `flex: 0 0 auto` + nowrap + horizontal scroll; scrollbar hidden.

## What I saw in peer areas
- systems: Dialogs already use a 9 px floor and consistent dark-brown/gold theme.
- balance: boss tip line now stays on one row.

## One thing blocking a Play Store release
- The row still scrolls at 640 wide and looks unfinished; a deliberate "More" drawer would read as a finished product. Not done this wave.