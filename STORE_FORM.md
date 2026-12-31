# Play Console form answers

Short answers for the store forms. Keep them true. If a feature is added,
change the answer in the same wave.

## App content

- **Ads:** No. The game shows no ads.
- **In-app purchases:** No.
- **App access:** All content is open. No login, no account, no code needed.
- **Content rating:** Fantasy violence (monsters and bosses), no blood detail,
  no gambling, no user chat, no location sharing.
- **Target audience:** 13 and older. Fantasy combat is the main theme.
- **News app:** No.
- **Data safety:** No data collected and no data shared. The game sends nothing.
  All progress stays in local storage on the device. No account, no analytics,
  no crash reporting to a server.
- **Data deletion:** The player deletes the hero and its backup copies in
  Settings → Save → Delete save (verified in-app; settings and a local error
  log remain until app data is cleared or the game uninstalled). No account
  and no server data exist to delete. Evidence and open items:
  `PLAY_POLICY_AUDIT.md` (2026-12-26).
- **Government app:** No.
- **Financial features:** None.
- **Health:** None.

## Store listing

- **Version:** versionName **1.1.0** for the first release (Walter's
  call 2026-12-26; in-game changelog matches). Release notes for 1.1.0
  should describe the whole game, not an update — there is no earlier
  public version.

- **Title:** Eldmere: The Ninth Oath
- **Short description:** Squire of the Ninth Oath — offline RPG of quests, skills & loot in Eldmere.
  (Same text as `LISTING.md`; keep the two in step.)
- **Category:** Role Playing
- **Tags:** offline, single player, fantasy, cute
  (Same tags as `LISTING.md` and `RELEASE.md`.)
- **Contact email:** the developer address in the Play account.
- **Privacy policy:** https://mindoblivion.github.io/game-privacy/eldmere/
  (live, verified 2026-12-12). Paste this URL into Play Console. It says:
  no data collected, no network calls, saves stay local.

## Graphics that Play needs

| asset | size | status |
|---|---|---|
| App icon | 512x512 PNG | present: `store-assets/store-icon-512.png` (512x512, 32-bit RGBA PNG) |
| Feature graphic | 1024x500 PNG | present: `store-assets/feature-graphic-1024x500.png` (1024x500, verified 2026-12-12) |
| Phone screenshots | 2 or more, 16:9 | present: 4 at 1280x720 in `store-assets/screenshots/` — build captures, see note below |
| Tablet screenshots | optional | not planned |

The four screenshots in the repo are build captures (title, village, bag,
market), not signed-build phone captures; a few emoji labels render as empty
boxes in them. They satisfy Play's size rules, but before final submission
re-take at least two from the signed build on a real phone (landscape,
1920x1080 or higher; town, a fight, a dialog, the journal) and replace them,
per `RELEASE.md`. Never upload `store-assets/screenshots/legacy-860x400/`
(2.15:1, fails Play's aspect rule).

Skill count, if a form or page asks: 27 total = 24 skills + 3 oath skills
(Oathkeeping, Wardcraft, Cartography), as stated in `LISTING.md`.

## Audit notes (2026-12-26, `PLAY_POLICY_AUDIT.md`)

- Source manifest declares no permissions and the only Android libraries are
  AndroidX WebKit/Core, but check the **merged** manifest in the signed AAB
  (`aapt2 dump permissions`) before filing — library entries can appear there.
- `navigator.vibrate` calls are silent no-ops on Android without the
  `VIBRATE` permission, which is not declared. Adding it is Walter's call
  (normal permission, no Data Safety impact, policy sentence changes).
- Privacy policy contact email and the Play contact email must agree; the
  policy's deletion sentence is broader than Delete save's behaviour
  (settings/error log remain) — proposed wording is in the audit file.

## Amazon Appstore (Fire tablets)

Amazon ended its Android mobile store on 2025-08-20. Only the Fire OS release
track is left (Fire tablets, Fire TV). Eldmere targets Fire tablets: the
manifest requires a touchscreen, so Fire TV is filtered out.

- **Binary:** the `Android bundle` workflow already builds a signed release
  APK and AAB. Amazon takes either on the Fire OS track; upload
  `app-release.apk` (AGP zip-aligns it) or `app-release.aab`. Same package
  `com.phatass.eldmere`. Amazon strips the upload signature and re-signs the
  app; the game does not check signatures. Use the same `versionCode` as the
  Play upload, and raise the workflow floor (`VERSION_CODE_FLOOR`) when a
  higher code ships on either store.
- **Icons:** small `store-assets/amazon-icon-114.png` (114x114, 32-bit RGBA);
  large `store-assets/store-icon-512.png` (512x512, 32-bit RGBA).
- **Screenshots:** 3 to 10 at a listed size. The 1280x720 captures in
  `store-assets/screenshots/` fit. Never upload `legacy-860x400/`.
- **Promotional image (optional):** `store-assets/feature-graphic-1024x500.png`.
- **Descriptions:** title, short and long description from `LISTING.md`. The
  long description fits Amazon's 4,000-character limit (`test:release` guards
  it).
- **Privacy and rating:** same privacy policy URL; Amazon privacy labels say
  no data collected, no data shared; IARC content rating answers as above
  (fantasy violence, no ads, no in-app purchases).
- **Fire OS fit:** no Google Play services dependency; WebView uses Amazon
  WebView; targetSdk 36 clears every Fire OS minimum (Fire OS 16: 36, 14: 34,
  8: 30, 7: 28, 6: 25) and minSdk 24 covers Fire OS 6 and later. Save export
  falls back to the share sheet and import to `ACTION_GET_CONTENT` when a
  Fire OS build has no Android document picker.
- **Not tested on a Fire device.** A Fire tablet pass is still a device gate:
  launch offline, save export/import, Android Back, landscape safe areas.

## Release track

1. Internal testing first. Install on one phone, run `DEVICE_TEST.md`.
2. Fix what the device shows.
3. Closed testing with 12 testers for 14 days (the current Play rule for new
   personal accounts). The clock starts at the first closed rollout — do not
   start it until the RC is the build meant to ship. Full pack, draft tester
   text (unapproved, unsent) and exit criteria: `CLOSED_TEST.md`.
4. Production.
