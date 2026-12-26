# Release-candidate checklist — Eldmere: The Ninth Oath

One page from "code is ready" to "uploaded". Detail stays in `RELEASE.md`
(process), `DEVICE_TEST.md` (phone steps), `LISTING.md` / `STORE_FORM.md`
(store copy and form answers) and `ART-BUDGET.md` (art ceiling). This file
only tracks state: check a box when there is evidence, not intention.
Prepared 2026-12-26 (Lane C, wave 2). Nothing below is checked yet unless
it says so with a date.

## Version number — decided 2026-12-26: keep 1.1.0

- [x] Walter's call: **keep `versionName` 1.1.0** (no bump). It matches
  `app/build.gradle.kts` default, `web/package.json` and the `LISTING.md`
  screenshot note. The in-game changelog's old 1.2/1.3/1.4 entries were
  development milestones that never shipped as separate releases; their
  contents are folded into the single **1.1.0** entry in
  `web/src/changelog.ts` (1.0.x entries remain as pre-release history),
  so players install "1.1.0" and read "What's new in 1.1.0".
  `npm run test:release` now fails if the newest changelog version,
  `web/package.json` version and the Gradle `versionName` default drift
  apart. `versionCode` is separate: CI builds
  `max(run number + 100, 104)`; never upload a code at or below the
  last shipped one (103).

## Content truthfulness (verified 2026-12-26, from code)

- [x] Counts derive from data and match the listing: **21 quests**
  (8 story + 13 side), **40 oath points** (27 story + 13 side),
  **13 Boss Codex bosses** (`web/src/data/bossCodex.ts`; Magmaw is a
  further boss stat block outside the Codex, so always say "Boss Codex
  bosses", never "13 bosses" flat), **28 lore codex entries**,
  24 skills + 3 oath skills, 16 regions, 293 items, 7 bounties, 8 pets.
- [x] `npm run test:release` now checks total/side quests, OP, Boss
  Codex and lore codex counts and the store-promo captions, not just
  story quests/skills (45 checks, green 2026-12-26). Promo captions that
  said "20 quests / twelve bosses / MMORPG" were fixed and regenerated;
  promo images are still compositions, **not** screenshots.
- [x] Step Sideways (Wave A, integrated 2026-12-26): step into the
  Gloom in 10 open zones (10 shadow-stone gloom secrets, Hollow Echo
  pressure), 13 lantern shrines (rest/travel/wake), 37 authored wisp
  notes, codex 28. LISTING/README/changelog state the true counts;
  `test:sideways-gloom` + `test:sideways-shrines` +
  `test:sideways-wisps` are wired into `test:all`. Device verdict on
  Gloom readability/HUD fit still Walter's (see placement report).
- [ ] Re-run `npm run test:release` on the exact RC commit and paste the
  count line into the release notes. Any count change after this point
  needs the listing, README and promo captions updated in the same change.

## CI (GitHub Actions)

- [ ] Actions minutes/storage reset **2027-01-01**; until then CI may be
  billing-blocked. Do not treat a billing-blocked run as a code failure,
  and do not merge on a stale green. First RC step after the reset:
  push, watch **CI** (`test:all` + build, plus smoke job) and
  **Android bundle** go green on the RC commit.
- [ ] Confirm the smoke job's `npm run test:perf` runs (the file was
  missing and was recreated 2026-12-26; see Performance) and record its
  five zone p95s. Headless rail is p95 ≤ 50 ms per zone.
- [ ] Confirm `web/package-lock.json` is present in the repo (CI uses
  `npm ci` with it as the cache key; a checkout without it cannot run CI
  as written).

## Performance / size (measured 2026-12-26, this build machine)

- JS chunks (minified): game-engine 183.1 kB, vendor 142.7 kB,
  game-data 136.8 kB, game-canvas 90.5 kB, entry-shared 88.4 kB,
  hud 85.9 kB, dialogs 80.0 kB, game-components 54.5 kB,
  settings-modal 16.0 kB, GameApp 11.1 kB, index 3.2 kB. Total JS
  892.3 kB; no chunk near the 500 kB warning limit. Title screen loads
  index + vendor + entry-shared (~234 kB) + `title_bg.jpg` (211.7 kB);
  game chunks load on ENTER REALM.
- `dist/` total 3,071,280 B after lossless oxipng of the three PWA icons
  (460,321 → 152,352 B, pixels identical). Voice audio (~1.17 MB) is now
  the largest payload block; game art 1,175,109 B of the 1.5 MiB budget
  (74.7%, 397,755 B headroom, Dec 26 Hearth & visual waves — see `ART-BUDGET.md`).
- Headless zone p95 (860×400, recreated `test:perf`, throttled build
  machine — treat as a regression rail, not a phone verdict): Starter
  Isle 51.3 ms, Brindle 77.8 ms, Ember Caves 47.6 ms, Cindervale Isle
  46.4 ms, Deep Emberwilds 40.4 ms. Brindle (40×40, buildings, most
  entities) is the hot zone; Starter/Brindle exceeded the 50 ms rail
  here.
- **Wave 3 (2026-12-26): static ground layer cached offscreen** (the
  structural win named above). Profiled first: Brindle drew ~4,315 canvas
  ops/frame (800 beginPath / 497 fill / 397 stroke; JS only ~11% of CPU,
  software raster the rest). Pass 1 now renders once into a
  viewport-plus-192px-margin layer, blitted 1:1 device-pixel-snapped each
  frame; water glitter/sparkle and the lava core draw live over it, and
  animated/elevated tile lists are precomputed per zone instead of a
  40×40 rescan. Same scene afterwards: **2,396 ops/frame (−44%)**,
  strokes 397 → 205, settled Brindle window avg 34.5 → 19.2 ms and p95
  67.3 → 23.0 ms on this loaded machine; screenshot compared visually
  identical (the only intentional pixel change is the tile-palette NaN
  fix below). `test:perf` now waits out its 120-frame buffer before
  reading p95, so chunk-load frames no longer contaminate the first
  zones. Final run on this machine (parallel lanes running):
  **rail passed all five zones** — Starter 33.2 ms, **Brindle 30.0 ms**
  (avg 22.9), Ember Caves 26.1, Cindervale 30.3, Deep Emberwilds 16.8;
  Brindle baseline before the cache on the same machine was p95 89.7 ms.
  Re-measure on CI hardware and on device before treating the rail as
  settled; headless still does not substitute for the phone check below.
- **Tile-palette NaN fix (same wave):** `darken`/`lighten` only parsed
  `#rrggbb`, so 3-digit `TILE_COLORS` (`#aaa`, `#555`, `#ddd`, `#eef`)
  and tilePalette's second darkening of an `rgb()` string produced
  `rgb(NaN,NaN,NaN)` — an invalid fillStyle canvas silently ignores, so
  water rims, elevated bases and stone/snow/marble tiles painted with
  the previous tile's colour. Now parsed properly (`canvasFx.ts`,
  unit-tested). Expect those tiles to take their intended shade.
- **Save delete/import/restore fix (same wave):** the reload after
  Delete save / WIPE / import / restore let the pagehide autosave rewrite
  the in-memory hero over the result (deleted heroes resurrected;
  verified headless). Autosave is now suspended before those reloads and
  WIPE uses the verified delete. Device proof is still on the checklist
  below (export → delete → import).
- [ ] Device frame check (`DEVICE_TEST.md` steps 4–7): Show FPS on,
  Starter Isle → Brindle → Ember Caves, record fps/p95 per zone.
  Target 60 fps, p95 < 18 ms on a mid-range phone; back of phone not
  hot after 10 minutes. Headless numbers never substitute for this.

## Device acceptance (Walter / real phone)

- [ ] Full `DEVICE_TEST.md` pass on one mid-range phone (and the small
  phone if available): landscape/safe area, daylight readability, touch
  targets at 640×360 and 860×400, Android Back behaviour, sound/mute
  persistence, airplane-mode cold start + 10 minutes offline.
- [ ] Record installed `versionName`/`versionCode` from the tested
  artifact (see version call above).

## Save recovery (device, before any upload)

- [ ] Play, Home, reopen — hero intact. Swipe away, reopen — intact.
- [ ] Settings → Save: export to file, delete save, import the file —
  hero returns with quests/OP/skills unchanged.
- [ ] Kill the app mid-save and reopen; storage-full shows the red
  "Save failed" chat line instead of losing the hero silently.
- [ ] Upgrade path: install RC over the previous build (same signing
  key) with an existing hero — save loads, no reset. (A disposable-key
  rehearsal APK cannot prove this; it needs the production key.)

## Signing (Walter only)

- [ ] Walter creates/custodies the permanent upload keystore offline;
  no key material or passwords in chat or git.
- [ ] Four GitHub Actions secrets configured by Walter:
  `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD` (alias `upload`),
  `UPLOAD_CERT_SHA256`. Without all four, CI produces a disposable-key
  rehearsal marked NOT FOR PLAY — never upload that.
- [ ] Manually dispatch **Actions → Android bundle** from `main`,
  download `eldmere-release-aab-<code>`, verify signature + R8 mapping
  step green, install the signed APK on the phone once before upload.

## Store listing assets (genuine captures)

- [ ] Replace `store-assets/screenshots/01–04` (1280×720 web captures,
  some emoji render as boxes) with **genuine screenshots from the signed
  build on a real phone**, landscape, ≥1920×1080 preferred: title/town,
  a fight, a dialog, the journal. At least 2, at most 8, 16:9.
- [ ] Never upload `promo-*` compositions or `capture-*` headless shots
  as gameplay screenshots; never upload any 860×400 (2.15:1) legacy set.
- [ ] Icon 512×512 and feature graphic 1024×500 present and current
  (release test checks sizes; a human checks they still look like the
  game). Listing text = `LISTING.md` verbatim, English only, no
  multiplayer/online/MMORPG/cloud-save/second-language claims.

## Play Console

- [ ] App content forms per `STORE_FORM.md`: no ads, no IAP, all content
  open (no login), content rating (fantasy violence), target audience
  13+, not a news/government/financial/health app.
- [ ] **Data safety: no data collected, no data shared** (no accounts,
  no network permission, no analytics/crash reporting; saves local
  only). Data deletion = Settings → Save → Delete save. Privacy policy
  URL from `STORE_FORM.md` pasted and loading.
- [ ] Category Role Playing; tags offline / single player / fantasy /
  cute; contact email = Play account developer address.

## Testing tracks

- [ ] Internal testing first: upload signed AAB, install from Play on
  the phone, run `DEVICE_TEST.md` against that install.
- [ ] Read the **pre-launch report** (crashes, ANRs, screenshots at
  640×360 / 860×400 on real hardware) before widening the track.
- [ ] Closed testing: **12 testers for 14 days** (current rule for new
  personal accounts). The 14-day clock starts at the first closed
  rollout — do not start it until the RC is the build you mean to ship.
  Recruitment wording needs Walter's exact-text approval before sending.
- [ ] Production only after closed test completes with no save-loss,
  crash or listing-accuracy findings open.

## Art budget gate

- [ ] `python3 scripts/art-pipeline.py --check` passes on the RC commit
  (game art < 1.5 MiB; currently 1,175,109 B). Any new binary art has a
  `LICENSES.md` row in the same change and a reason a procedural sprite
  could not serve. `web/public/**` (icons, voice) ships too but sits
  outside that gate — check its total separately before upload.


## Deepening + polish wave (2026-12-26)
- Expedition keys Depth 1-10 (3 expeditions, printed affixes, graded
  clears), 26 boss remnants (choose 1-of-2, rematch earns other, attune 3),
  Lantern Ledgers (7 regions/109 tasks, retroactive derived progress),
  Iron/Ashen oath modes (creator-only), Second Oath NG+ (snapshot-verified
  transition, pre-oath hero = restore backup).
- Polish: 6 Blender props (portal/chest/agility/cave/ferry/gem stall) +
  zero-byte mappings kill most emoji spawns; journal Deepening/Ledgers tabs;
  HUD More buttons; axe-core audit 1 violation (scrollable-region-focusable).
- Tools: sharp/free-tex-packer/gltf-validator adopted build-time
  (scripts/art-tools.mjs, TOOLS.md); atlas trial only, no runtime loader.
- Gates unchanged: Walter device/fun, genuine phone screenshots, signing,
  Console/closed test, CI after Jan 1.
