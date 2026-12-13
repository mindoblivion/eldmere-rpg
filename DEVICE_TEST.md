# Device test — the steps that need a real phone

These steps cannot run in the build machine. Do them on one mid-range Android
phone and one small phone. Write the result next to each line.

## Install

1. Latest passing rehearsal: [run 49077778701](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701), commit `8eca5bc7`, versionName `1.1.0`, versionCode `156`. [Download rehearsal APK artifact](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16660881522) (`eldmere-release-rehearsal-NOT-FOR-PLAY-156`) for a disposable fresh-install smoke test. Matching debug APK: [16661185486](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16661185486). For production-signature acceptance, manually dispatch the Android bundle workflow from `main` after all four signing secrets are configured and install the release APK from `eldmere-release-aab-*`. Never upload a rehearsal artifact to Play.
2. Open the app. The screen must stay in landscape.
3. Record the installed `versionName` and `versionCode` from the tested artifact. The local Gradle default is 1.1.0 (103); the CI Android workflow deliberately builds at `max(run number + 100, 104)`, so use the exact workflow artifact version and check it is greater than the last Play upload.

## Speed and heat

4. Turn on **Options → Display → Show FPS: ON**.
5. Walk around Starter Isle, then Brindle, then the Ember Caves.
6. Write the fps and the p95 ms at each place. Target is 60 fps, p95 under 18 ms.
7. Touch the back of the phone after 10 minutes. It must not feel hot.

## Read and reach

8. In daylight, read the smallest labels: OBJECTIVE, quest rows, tab labels.
9. Tap every top action, every bottom tab, and every row in the "More" drawer.
10. Check that no button sits under another button at 640x360.

## Save safety

11. Play for 2 minutes, then press Home. Open the app again. Progress must stay.
12. Open **Settings → Save**. Read the save line (name, combat, size, backup).
13. Press **Copy diagnostics** and paste it into a note. It must paste.
14. Swipe the app away from the task switcher. Open the app again. Progress must stay.
15. Export the save file, delete the save, then import the file. The hero must return.

## Sound

16. Tap once on the title screen. Music must start.
17. Mute, close the app, reopen. The game must stay muted.
18. Check that NPC voices play only when **NPC Voices** is on.

## Motion and colour

19. Set **Reduce Motion: ON**. Tree sway, bobbing and rising damage numbers must stop.
20. Open the Treasure Album. Rarity shows a colour and a word (COMMON, RARE, ...).

## Record

| check | phone 1 | phone 2 |
|---|---|---|
| landscape locked | | |
| fps Starter Isle / Brindle / Ember Caves | | |
| p95 ms | | |
| heat after 10 min | | |
| smallest label readable in daylight | | |
| every button tappable | | |
| save after Home | | |
| save after task kill | | |
| export and import save | | |
| music starts on first tap | | |
| mute remembered | | |
| reduce motion works | | |
