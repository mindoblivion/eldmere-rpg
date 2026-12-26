# Eldmere: The Ninth Oath

Offline single-player fantasy RPG for Android (landscape, WebView wrapper in
`app/`, game in `web/`). No accounts, no network calls, no ads; saves stay on
the device. English only.

Current content: 16 regions, 292 items, 24 skills + 3 oath skills, 8 story
quests + 13 side quests (21 quests, 40 quest points), 13 Boss Codex bosses,
27 lore codex entries. A carried lantern can be set down
to light dark places and relit when it goes out, and Brindle's nine lanterns
relight as story quests are handed in. `web/tests/release.ts` (`npm run test:release` in `web/`) fails if
these counts drift from the game data.

- Store copy and truthfulness rules: `LISTING.md`, `STORE_FORM.md`
- Release and signing process: `RELEASE.md`, `DEVICE_TEST.md`
- Team working picture: `TEAM_BRIEF.md`; open jobs: `JOBS.md`
- Licenses: `LICENSES.md`
