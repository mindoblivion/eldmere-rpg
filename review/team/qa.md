# qa — wave 5 note

## What I changed
- `web/tests/playthrough.ts`:
  - HUD layout maths, with two exported helpers (`estimateActionButtonWidth`,
    `estimateActionRowWidth`) so Hud can reuse the estimate later. The primary
    row (Character, Journal, Bounties, Bestiary, POH, CoX, More) is 348 px. That
    fits 718 px at 860x400 and 500 px at 640x360.
  - Save safety: reads `GameApp.tsx` and requires a save on `visibilitychange`,
    `pagehide` and `freeze`, and a `saveGameState(stateRef.current)` call.
  - Settings round trip: defaults fill a missing key, a partial save keeps the
    default music volume (70), an unknown future key does not break the load,
    and `reduceMotion` loads as a boolean.
- `web/tests/release.ts`: new check that `web/src` has no `fetch`, `XMLHttpRequest`,
  `WebSocket` or `sendBeacon`, so the "offline" listing claim stays true.
- The 8 quest / 27 QP / 20 codex counts still pass.

## Output (tail)
- `PASS  HUD action row fits 860x400 without scrolling  (348 of 718 px)`
- `PASS  HUD action row fits 640x360 (500 px)  (348 of 500 px)`
- `PASS  save safety: saves when Android freezes the app`
- `PASS  settings: reduceMotion defaults to a boolean`
- `PASS  the game has no network calls (offline claim holds)`
- `All playthrough checks passed.` and `Release gate passed.`

## What I saw in peer areas
- systems added a real `freeze` listener in `GameApp.tsx` (line 123), next to
  `pagehide`. That closes the Android freeze gap.
- canvas/settings added `reduceMotion` with a `prefers-reduced-motion` fallback.
- The test bundle is not type-checked, so both helpers stay inside the test file.

## One thing blocking a Play Store release
- Still no real-phone run: fps, daylight contrast and a signed AAB come from a
  device and the Play Console, not from this repo.
