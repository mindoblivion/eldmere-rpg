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
- **Short description:** A pocket RPG of oaths, lanterns and old crypts.
- **Category:** Role Playing
- **Tags:** offline, single player, pixel art, fantasy, adventure
- **Contact email:** the developer address in the Play account.
- **Privacy policy:** not required when no data is collected, but a short page
  is safer. It must say: no data collected, no network calls, saves stay local.

## Graphics that Play needs

| asset | size | status |
|---|---|---|
| App icon | 512x512 PNG | present in `store-assets/` |
| Feature graphic | 1024x500 PNG | **missing** |
| Phone screenshots | 2 or more, 16:9 | **missing** (current shots are build captures) |
| Tablet screenshots | optional | not planned |

Screenshots must come from a real phone. Take them in landscape at 1920x1080 or
higher, and show the town, a fight, a dialog and the journal.

## Release track

1. Internal testing first. Install on one phone, run `DEVICE_TEST.md`.
2. Fix what the device shows.
3. Closed testing with 12 testers for 14 days (the current Play rule for new
   personal accounts).
4. Production.
