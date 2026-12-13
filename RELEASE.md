# Release checklist — Eldmere: The Ninth Oath

Machine-checked parts:

```sh
cd web
npm run test:all       # every node suite, including save, combat and loot audits
npm run typecheck      # src AND tests
npm run build
npm run test:smoke     # browser smoke + phone layout overlap check (needs Playwright)
```

`npm run test:all` runs typecheck plus playthrough, balance, first-ten,
first-minute, release, guard, save-system, engine-combat, loot-progression,
loot-beam, canvas-fx, mobile, mesh-props and regression suites. Latest current-main CI [run 49077778712](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778712) passed both `test:all` and the Playwright smoke job, including the casket/raid reward integrity regressions. Latest Android bundle rehearsal [run 49077778701](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701) passed the complete suite, debug APK, disposable-key minified release APK, R8 WebView bridge guard and cleanup; its release APK is versionCode 156 and is NOT FOR PLAY. Device-QA artifact [16660881522](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16660881522) and debug APK [16661185486](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16661185486) use a disposable key; the production AAB was not produced because signing secrets are absent.

CI (`.github/workflows/ci.yml`) now runs the same complete `test:all` gate
on every push and pull request, in addition to the production web build.
The separate smoke job installs Chromium and checks 640x360 and 860x400:
banner, enemy panel, quest toast, chat and tab bar must not overlap, goal
text must be whole, and Options quality words must fit. The Android bundle workflow also runs the complete suite before building the APK/AAB. It now builds both a minified release APK and AAB, requires all four production signing secrets (`KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD`, `UPLOAD_CERT_SHA256`) together, checks that both artifacts match the expected upload certificate, and verifies that R8 preserves `MainActivity`, `SaveBridge` and `exportSave`. Without production secrets it uploads a clearly marked disposable release APK for device smoke testing only; the throwaway AAB is deleted.

One real bug came out of that triage and is fixed: eating one bread from the
starting stack of five used to delete all five, because `removeFromInventory`
emptied the whole slot for a non-stackable item. It now takes one.
`.github/workflows/android.yml` builds the debug APK, minified release APK and AAB (signed with a disposable key for rehearsal, production key only when all signing secrets exist) with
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

1. **Build the signed bundle.** Configure the four GitHub Actions secrets: `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD` (alias `upload`), and `UPLOAD_CERT_SHA256` (owner-confirmed SHA-256 certificate fingerprint). Relevant `main` pushes automatically run a throwaway-key minified release rehearsal and upload `eldmere-release-rehearsal-NOT-FOR-PLAY-*` for disposable smoke tests; never upload that artifact to Play. To build the production candidate, manually dispatch **Actions → Android bundle** from `main` after all four signing secrets are configured; download `eldmere-release-aab-*` containing the production-signed AAB, matching release APK and R8 mapping.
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
