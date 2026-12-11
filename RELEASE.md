# Release checklist — Eldmere: The Ninth Oath

Machine-checked parts:

```sh
cd web
npm run test:all       # every node suite, including save, combat and loot audits
npm run typecheck      # src AND tests
npm run build
npm run test:smoke     # browser smoke + phone layout overlap check (needs Playwright)
```

`npm run test:all` runs playthrough, balance, first-ten, first-minute, release
and guard, in that order. Every suite in that list must pass.

CI (`.github/workflows/ci.yml`) runs typecheck, build, the node suites and the
browser smoke job on every push/PR. The smoke job installs Chromium and checks
640x360 and 860x400: banner, enemy panel, quest toast, chat and tab bar must
not overlap, the goal text must be whole, and the Options quality words must
fit. A layout defect on a phone now fails CI instead of reaching the store.

## Suites not in the gate

Three test files were added on 2026-12-11 and never run. They do not match this
code, so they are not wired into CI. Do not add them until each one passes.

- `web/tests/save-system.ts` does not compile: it imports `validateSaveText`,
  `importSaveText` and `deleteSave` from `saveSlots.ts`, and those names never
existed there. The shipped file exports `loadSaveFromText`, `restoreSaveBackup`,
  `hasValidSave`, `saveFileName`, `saveHealthText`.
- `web/tests/audit-loot-progression.ts` does not compile: it imports `burnLog`,
  `craftProductionRecipe` and `carveYewBow` from `engine.ts`, and those
  functions do not exist.
- `web/tests/engine-combat.ts` compiles and 7 of 42 checks pass. The other 35
  describe behaviour the engine does not have (ranged XP, spec use, freeze
  caps, affix max hit, gravestone rules and more). Triage each one before you
  trust it: some are real gaps, some are guesses.

One real bug came out of that triage and is fixed: eating one bread from the
starting stack of five used to delete all five, because `removeFromInventory`
emptied the whole slot for a non-stackable item. It now takes one.
`.github/workflows/android.yml` builds the debug APK (and the signed AAB
when the keystore secrets exist) with
`versionCode = max(run number + 100, 104)` — 103 already shipped and Play
rejects non-increasing codes, so never upload a hand-built bundle without
passing `-PVERSION_CODE` above the last shipped code. Suites are seeded
(`web/tests/seed.ts`) so CI is reproducible; `ELDMERE_TEST_SEED=random`
runs them unseeded to hunt balance variance.

`test:release` covers: title and short description length, listing counts against
the game data, English-only copy, no unshipped claim, icon 512x512, feature
graphic 1024x500, two screenshots, targetSdk 36, minSdk 24, landscape lock, no
network permission, no native `.so` (so the 16 KB page rule does not apply), and
game art under 1.5 MB.

## What a machine cannot check

Do these once on a real phone before upload. Nothing here has been done yet.

1. **Build the signed bundle.** Set `KEYSTORE_PATH`, `STORE_PASSWORD`,
   `KEY_PASSWORD` (alias `upload`) and run `./gradlew bundleRelease`. Install the
   debug APK on the phone first and repeat the list below.
2. **Landscape and safe area.** The activity is landscape locked. Check that no
   tab, button or chat line sits under the notch or the rounded corner.
3. **Read the small text.** 7-9 px gold labels on dark brown. Hold the phone at
   arm's length in daylight. If a label is unreadable, it is a bug.
4. **Touch targets.** Left thumb on the joystick, right thumb on the tabs. No
   button under another button at 640x360 and at 860x400.
5. **Frame rate.** Open with `?perf=1` in a browser to see the frame readout. On
   the phone, play a busy zone for one minute and watch for stutter.
6. **Save safety.** Play, close the app, reopen: the hero is there. Then use
   Settings > Save: export, delete, import. Then kill the app mid-save and
   reopen.
7. **Sound.** Music, ambience, NPC voice and the mute switch. All must obey the
   sliders and stop when the app goes to the background.
8. **Offline.** Turn on airplane mode, cold start, play 10 minutes.
9. **Screenshots.** Take at least two from the signed build on the phone. Replace
   the build captures in `store-assets/screenshots/` and keep them 320 px or
   larger on the short side.

## Play pre-launch report

This is the only device test this machine cannot run. Upload the signed bundle
to an internal testing track, then open **Testing > Pre-launch report** and run
it. Google installs the build on real phones and returns crashes, ANRs, warnings
and screenshots. Read the screenshots first: they show the HUD at 640x360 and
860x400 on hardware, which no browser here can prove.

## Play Console

- App content: Data safety form says **no data collected** (no accounts, no
  network permission). Content rating questionnaire: fantasy violence, no ads.
- Category Role Playing; tags offline, single player, fantasy, cute.
- Do not claim a second language. The game and the listing are English only.
- Keep `LISTING.md` and the store page in step: `npm run test:release` fails when
  a count in the page no longer matches the game data.
