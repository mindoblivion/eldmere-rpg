# hud — wave 3 note (solo, subagents unavailable)

## What I changed
- `web/src/Hud.tsx`: raised all remaining 6.5 px labels to 9 px (OBJECTIVE label, spell desc, sigil level/desc, quest rows, music track area).
- Added `text-shadow` to `.hud-quick-actions > button` for contrast on phone screens in daylight.
- Moved the seven secondary actions (Market, Honours, Log, Guild, Thorns, Crypts, Records) behind a "More" drawer on phone screens (compact/short), so the row no longer scrolls or clips; they stay inline on wider screens. Verified at 640x360: "More" opens the dropdown with all seven.

## What I saw in peer areas
- systems: Dialogs already use a 9 px floor and consistent dark-brown/gold theme.
- balance: boss tip line now stays on one row.

## One thing blocking a Play Store release
- The drawer is in place, but it has not been tried on a real phone; touch targets and outside-click dismissal still need a device check.