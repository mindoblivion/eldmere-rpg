# Eldmere: The Ninth Oath

Offline single-player fantasy RPG for Android (landscape, WebView wrapper in
`app/`, game in `web/`). No accounts, no network calls, no ads; saves stay on
the device. English only. Built for Google Play (AAB) and the Amazon Appstore
for Fire OS tablets (signed APK); see `STORE_FORM.md`.

Kindled combat (parry/rally/poise/flask) + 4 difficulty tiers with printed multipliers, and 6 Sigil Arts (weapon skills) earned from bosses/quests — one slotted at a time at a lit shrine or the Hero's Cottage, armed for the next attack at a printed Special Attack cost/cooldown. Current content: 16 regions, 293 items, 24 skills + 3 oath skills, 8 story
quests + 13 side quests (21 quests, 40 oath points), 13 Boss Codex bosses, 6 Sigil Arts,
28 lore codex entries, 13 lantern shrines, 10 gloom secrets and
37 authored wisp notes, 26 boss remnants, 7 lantern ledgers (109 tasks),
expedition keys to Depth 10, Iron/Ashen modes and Second Oath NG+. A carried lantern can be set down
to light dark places and relit when it goes out, and Brindle's nine lanterns
relight as story quests are handed in. With the lantern lit you can step
sideways into the Gloom (stronger/richer creatures, 10 shadow-stone
secrets, Hollow Echo hunters; boss arenas refuse the step); a relit
shrine is a rest stop, a shrine-to-shrine travel point, and a wake
point after death; and 37 authored wisp notes wait near secrets,
bosses, shrines and gloom gates (`web/src/wisps.ts`) — offline
flavour, never player messages. `web/tests/release.ts` (`npm run test:release` in `web/`) fails if
these counts drift from the game data.

- Store copy and truthfulness rules: `LISTING.md`, `STORE_FORM.md`
  (includes the Amazon Appstore / Fire OS submission answers)
- Release and signing process: `RELEASE.md`, `DEVICE_TEST.md`
- Team working picture: `TEAM_BRIEF.md`; open jobs: `JOBS.md`
- Licenses: `LICENSES.md`
