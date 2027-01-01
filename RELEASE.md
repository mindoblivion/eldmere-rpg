# Release checklist — Eldmere: The Ninth Oath

## Recent gameplay integrity fixes (Dec 15, 2026)

- Casket opening now requires a valid casket item to be successfully removed from inventory before any payout is granted; stale prompts and repeated calls cannot mint rewards.
- Casket runes, coins and the random pool reward are deposited in the bank when inventory capacity is exhausted. The reward chat explicitly lists any banked overflow.
- Theatre of Thorns guaranteed coins, brews and combat potions also go to the bank when the inventory is full rather than disappearing.
- Regression coverage verifies absent/non-casket claims, full-inventory reward preservation, one-time raid payout and the player-facing bank-overflow notice.
- Latest main runs at the Dec 18, 2026 audit: CI [50361988311](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50361988311) and Android bundle [50361988297](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50361988297), both green on main commit `32b408c086a5`. Without production signing secrets the Android artifact is a disposable-key rehearsal and is **NOT FOR PLAY**; CI/emulator success does not replace real-phone acceptance or production-key signing. (Earlier Dec 15 evidence on `4eab3165a97a`, versionCode 217, is superseded by these runs.)


Machine-checked parts:

```sh
cd web
npm run test:all       # typecheck plus every node suite (see the list below)
npm run build
npm run test:smoke     # browser smoke + layout + contrast check (needs Playwright)
npm run test:perf      # zone frame times + cold start (needs Playwright)
```

`npm run test:all` runs typecheck plus playthrough, balance, first-ten,
first-minute, release, guard, save-system, engine-combat, loot-progression,
loot-beam, canvas-fx, mobile, mesh-props, kenney-props, regression, cc0-props,
blender-props, story-walk, audio-lifecycle and
visibility-lifecycle, in that order. Every suite in that list must pass.

CI (`.github/workflows/ci.yml`) runs the same complete `test:all` gate and the
production web build on every push and pull request. The separate smoke job
installs Chromium and runs `test:smoke` and `test:perf`. The smoke check covers
640x360, 860x400 and 360x640: banner, enemy panel, quest toast, chat and tab bar
must not overlap, the goal text must be whole, the Options quality words must
fit, and every visible text run on a panel must reach 4.5:1 contrast. The perf
check records the cold start and the p95 frame time in the five main zones
(Starter Isle, Brindle, Ember Caves, Cindervale Isle, Deep Emberwilds) and fails
a zone above 50 ms on the headless build machine. That rail catches a zone that
gets much slower. The phone target (60 fps, p95 under 18 ms) is still
`DEVICE_TEST.md` steps 4-7.

`test:guard` checks the features a stale file copy once removed: save export
through the Android bridge, the daily oath, the bread stack, the Android Back
bridge, the save-failed chat warning, the crash note on the next launch, the
ready marker the emulator smoke waits for, and that every Options
field is really read by the game (no dead switches, no player-facing test
button).

`test:walk` is the dead-end walk. It proves that every story quest unlocks from
the opening quests, every objective target (NPC, boss, zone, item) exists,
every quest giver stands in a zone, every branch can be chosen and handed in,
the Act 3 branch changes the final scene, the endgame has an open goal, and
every bounty, slayer task and riddle step has a target that really spawns or
stands in its zone.

`test:release` covers: title and short description length, listing counts against
the game data, English-only copy, no unshipped claim, no unverified
device-screenshot claim, icon 512x512, feature graphic 1024x500, two screenshots,
targetSdk 36, minSdk 24, landscape lock, no network permission, no native `.so`
(so the 16 KB page rule does not apply), game art under 1.5 MB, and the Amazon
Appstore checks: 114x114 small icon, alpha channel on both icons, three or more
screenshots at Amazon-accepted sizes, Fire OS 6+ minSdk, targetSdk for Fire OS
16, touchscreen-only device targeting and no Google Play-only libraries.

## Android bundle workflow

`.github/workflows/android.yml` builds the debug APK, the minified release APK
and the release AAB (signed with the production key only when all four signing
secrets exist), checks both release signatures, and runs
`scripts/verify-r8-mapping.sh` so R8 keeps `MainActivity`, `SaveBridge` and
the `exportSave`, `ready` and `exitToDesktop` methods. It then boots an Android
34 emulator, installs the release APK, starts it and waits for the
`eldmere-ready` marker file that the page writes through `EldmereAndroid.ready()`
only after React has rendered, so a blank WebView fails the build. Logcat is not
used for the wait: it stalled while software rendering kept the emulator busy.

The emulator runs with `-gpu swangle_indirect`, 2 cores and 3072 MB. The
graphics mode matters most: the emulator's SwiftShader GL path
(`swiftshader_indirect`) can crash the whole emulator process with SIGSEGV
while a WebView draws, and then adb loses the device about 45 s after launch.
`swangle_indirect` (ANGLE on SwiftShader) does not have that crash. Try 2 falls
back to `swiftshader_indirect` in case ANGLE fails on a runner. The 2 cores and
3072 MB leave room on the 4 vCPU runner, so software rendering and the guest
do not fight over every core. When a try fails after launch, the log shows the
emulator exit code (137 = killed, often for memory; 139 = crash) and the last
out-of-memory lines from the host. While the
WebView loads, one `adb` command can take much longer than 10 s. A slow answer
is not a lost device: the step waits up to 7 minutes for the marker with 45 s adb
timeouts, and it reconnects adb when the device is really missing. A try ends
only when the emulator process exits, when adb answers quickly and the device
is missing for 2 minutes straight, or when the wait runs out on a live device
(the page did not render, so no retry).

The emulator can still drop off adb or boot slowly on the shared runner. The
step tries up to 3 times, each on a fresh emulator and adb server. A dropped
connection, a boot timeout or a failed install counts as a runner fault and is
retried. If all 3 tries hit a runner fault, the step emits a warning and passes,
because the smoke did not run and the app is not proven bad. It also writes
**Emulator smoke: SKIPPED** in the run summary, with the line "The release APK
was not checked on a device in this run". A passing run writes **Emulator smoke: passed** there instead. The smoke checks more than the first frame. Before launch it turns on airplane mode and confirms it, and checks that the installed `versionCode` matches the version the workflow built. After the marker appears, it records the marker time in the run summary and fails without a retry when the marker took more than 90 s. It then waits 30 s and fails when the app process is gone or when the crash buffer or the system crash record holds an entry for the app. Last, it presses Home, starts the app again and checks that the same process returns to the front with no new crash record. These checks do not start the debug APK: the release APK did render, so the cause is not the minified build. A passing run lists the marker time, the checked `versionCode` and the other checks in the run summary. A skipped smoke also marks the release artifact:
the last step of the job adds **Release artifact NOT device-checked** to the run
summary and a warning named after the artifact (`eldmere-release-aab-<code>` or,
without signing secrets, the rehearsal APK). It says that the file was not
installed on a device. A passing or failed smoke adds no mark. If the emulator is healthy and the release APK
never writes the marker, the step does not retry: it starts the debug APK,
reports which build failed, and fails the run.

`versionCode = max(run number + 100, 104)`. Version code 103 already shipped and
Play rejects non-increasing codes, so never upload a hand-built bundle without
passing `-PVERSION_CODE` above the last shipped code. Raise
`VERSION_CODE_FLOOR` whenever a higher code ships outside this workflow.

The production AAB has not been built yet: signing secrets are absent, so the
workflow uploads a clearly marked disposable-key rehearsal APK for device smoke
testing and deletes the throwaway AAB. Find the newest green run in the Actions
tab (do not pin an old run id, and remember artifacts expire after 14 or 30
days). Suites are seeded (`web/tests/seed.ts`) so CI is reproducible;
`ELDMERE_TEST_SEED=random` runs them unseeded to hunt balance variance.

## What a machine cannot check

Do these once on a real phone before upload. Nothing here has been done yet.

1. **Build the signed production bundle.** Configure the four GitHub Actions
   secrets: `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD` (alias `upload`)
   and `UPLOAD_CERT_SHA256` (owner-confirmed SHA-256 certificate fingerprint).
   Then manually dispatch **Actions → Android bundle** from `main` and download
   `eldmere-release-aab-<code>`. The emulator smoke already passed on a
   disposable-key build, but the production-signed APK still needs one launch
   on a real phone.
2. **Landscape and safe area.** The activity is landscape locked. Check that no
   tab, button or chat line sits under the notch or the rounded corner.
3. **Read the small text.** 9 px gold labels on dark brown. Hold the phone at
   arm's length in daylight. If a label is unreadable, it is a bug. (The
   4.5:1 contrast check covers the HUD, the quest toast and Options at three
   screen sizes; it cannot judge glare or a cracked screen.)
4. **Touch targets.** Left thumb on the joystick, right thumb on the tabs. No
   button under another button at 640x360 and at 860x400.
5. **Frame rate.** Run `npm run test:perf` for the build-machine numbers, then
   on the phone turn on **Options → Display → Show FPS** and play a busy zone
   for one minute. Watch for stutter and write the p95.
6. **Save safety.** Play, close the app, reopen: the hero is there. Then use
   Settings > Save: export, delete, import. Then kill the app mid-save and
   reopen. With storage full, the game shows a red chat line: "Save failed".
7. **Sound.** Music, ambience, NPC voice and the mute switch. All must obey the
   sliders and stop when the app goes to the background.
8. **Android Back.** Open a dialog and press Back (closes only the dialog), then
   press Back in the world: the "Leave Eldmere?" card must show, and
   **Save and exit** must close the app with the hero saved. See
   `DEVICE_TEST.md` steps 11-13.
9. **Offline.** Turn on airplane mode, cold start, play 10 minutes.
10. **Screenshots.** Take at least two from the signed build on the phone.
    Replace the 1280x720 web captures in `store-assets/screenshots/` and keep
    them 320 px or larger on the short side.

## Play pre-launch report

This is the only device test this machine cannot run. Upload the signed bundle
to an internal testing track, then open **Testing > Pre-launch report** and run
it. Google installs the build on real phones and returns crashes, ANRs, warnings
and screenshots. Read the screenshots first: they show the HUD at 640x360 and
860x400 on hardware, which no browser here can prove.

## Amazon Appstore (Fire OS) upload

Amazon's Appstore now serves Fire OS devices only (Android-phone submissions
closed 2025-08-20). The same signed app works on both stores:

1. Run **Actions → Android bundle** on `main` with all four signing secrets.
2. **Google Play:** upload the AAB from artifact `eldmere-release-aab-<code>`.
3. **Amazon Appstore (Fire OS):** upload the signed APK (`app-release.apk`)
   from the same artifact. The workflow checks that this APK is zip-aligned,
   not debuggable, and has no Google Play-only libraries before upload.
4. Form answers, icon sizes (512x512 and 114x114, both PNG with alpha),
   screenshot sizes (3-10 at Amazon-accepted sizes) and Fire OS range
   (Fire OS 6+, minSdk 24, targetSdk 36) are in `STORE_FORM.md`.
5. Install the APK on a real Fire tablet (Fire OS 7 or 8) and run the same
   steps as `DEVICE_TEST.md` before publishing. The workflow emulator is an
   Android 34 image, not Fire OS.

## Play Console

- App content: Data safety form says **no data collected** (no accounts, no
  network permission). Content rating questionnaire: fantasy violence, no ads.
- Category Role Playing; tags offline, single player, fantasy, cute.
- Do not claim a second language. The game and the listing are English only.
- Keep `LISTING.md` and the store page in step: `npm run test:release` fails when
  a count in the page no longer matches the game data.

## Procedural sprite and mobile-landscape UI follow-up — 2026-12-19

- Added archive-independent procedural SVG fallbacks for item, creature and armor preview art. The missing 138-WebP archive is not a runtime dependency; the original creator artwork remains an optional later enhancement.
- Integrated item art into inventory, worn equipment, Treasure Album and Character Sheet; creature portraits are integrated into the Bounty Board.
- Ported the smoked-oak / aged-brass landscape HUD treatment and the compact 560–699px landscape target/toast lane to a clean branch based on current main, rather than merging the diverged historical feature branch.
- Added sprite-path and procedural-render regression coverage to `npm run test:all`, and extended browser smoke viewports to include 560×360 and 699×420.
- Validation is pending on the new clean branch. No real-phone touch/safe-area acceptance or production-signed AAB is claimed.

## 2026-12-20 — procedural sprites and landscape HUD merged

PR #21 merged to main as `b888aaff99a44ed82eaf375eab25d7d8d7304363`. Missing item, creature and armor artwork now has offline procedural SVG fallbacks; the original WebP sprite archive is optional. The mobile-landscape HUD refinements and regression coverage are included.

Post-merge CI: run `50697197809` passed production build, full tests, Chromium landscape smoke and performance. Android run `50697197746` passed debug APK, release rehearsal packaging, signature/R8 bridge checks and emulator launch. The release rehearsal uses a throwaway key and is not a Play upload. Production signing was skipped because no owner upload key was provided. Remaining gates: physical Android landscape/touch/device acceptance and production-signed AAB using the confirmed upload key.
