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
- **Data deletion:** The player deletes the save in Settings → Save → Delete save.
- **Government app:** No.
- **Financial features:** None.
- **Health:** None.

## Store listing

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

Skill count, if a form or page asks: 24 total = 21 skills + 3 oath skills
(Oathkeeping, Wardcraft, Cartography), as stated in `LISTING.md`.

## Release track

1. Internal testing first. Install on one phone, run `DEVICE_TEST.md`.
2. Fix what the device shows.
3. Closed testing with 12 testers for 14 days (the current Play rule for new
   personal accounts).
4. Production.
