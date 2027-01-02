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
| App icon | 512x512 PNG | present: `store-assets/store-icon-512.png` (512x512, verified 2026-12-12) |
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

## Amazon Appstore (Fire OS tablets) form answers

Amazon closed its Android-phone Appstore on 2025-08-20; the store now serves
Fire OS devices. Eldmere targets **Fire OS tablets** (touch), not Fire TV
(no touchscreen). The manifest declares `android.hardware.touchscreen` as
required, which keeps Fire TV out of device targeting. The game uses no
Google Play services, so the same app runs on Fire OS.

- **Binary:** the signed release **APK** (`app-release.apk`) inside
  workflow artifact `eldmere-release-aab-<code>`. Amazon also accepts an AAB,
  but the APK is the file the emulator smoke already installed and tested.
  Amazon re-signs the APK with your account signature; the CI upload key
  stays yours. Never upload an unsigned APK or a `NOT FOR PLAY` rehearsal APK.
- **Fire OS support:** minSdk 24, targetSdk 36. Fire OS 6 (API 25),
  Fire OS 7 (API 28), Fire OS 8 (API 30) and newer tablets can install it.
  Fire OS 5 tablets (API 22) are below minSdk and are not supported.
- **Google Play services:** none. No GMS, Play Billing, Firebase or ad SDKs.
  The workflow fails if the release APK declares Play-only components.
- **App details:** same title and description as `LISTING.md` (Amazon allows
  a title up to 128 characters and a description up to 4000; both fit).
  Category: Games > Role Playing. Price: Free. English only.
- **Icons (required, PNG with alpha):** large 512x512 =
  `store-assets/store-icon-512.png`; small 114x114 =
  `store-assets/store-icon-114.png` (made by
  `store-assets/generate_amazon_icons.py`).
- **Screenshots (3 to 10 required):** Amazon accepts 800x480, 1024x600,
  1280x720, 1280x800, 1920x1080, 1920x1200 or 2560x1600. Upload the four
  real captures `store-assets/screenshots/01-title.png` to `04-market.png`
  (1280x720). Never upload `promo-*` (compositions), `capture-*` (headless)
  or `legacy-860x400/` (wrong aspect).
- **Content rating:** same answers as Play: fantasy violence (monsters and
  bosses), no blood detail, no ads, no gambling, no location, no user
  interaction or user content.
- **User data privacy:** answer **No** to "Does your app collect user data
  or transfer user data to third-parties?" (same truth as Play Data Safety:
  no accounts, no network permission, local saves only). If Amazon asks for
  a privacy policy anyway, paste the same URL:
  https://mindoblivion.github.io/game-privacy/eldmere/
- **Devices:** after upload, check that Fire tablets are supported and
  Fire TV is not.
- **Not done yet:** one install and launch on a real Fire tablet (Fire OS 7
  or 8) with the same checks as `DEVICE_TEST.md`. CI runs an Android emulator
  only; the Amazon Appstore itself has not been tested from here.

## Release track

1. Internal testing first. Install on one phone, run `DEVICE_TEST.md`.
2. Fix what the device shows.
3. Closed testing with 12 testers for 14 days (the current Play rule for new
   personal accounts). The clock starts at the first closed rollout — do not
   start it until the RC is the build meant to ship. Full pack, draft tester
   text (unapproved, unsent) and exit criteria: `CLOSED_TEST.md`.
4. Production.
