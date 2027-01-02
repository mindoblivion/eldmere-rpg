# Device test — the steps that need a real phone

Latest green Android rehearsal at the Dec 18, 2026 audit: [run 50361988297](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50361988297) on main commit `32b408c086a5` (CI run [50361988311](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50361988311) also green). Its artifacts are CI-only; without production signing secrets the rehearsal uses a disposable key and is **NOT FOR PLAY**. Always take the newest green run (step 1) rather than this dated pointer.

These steps cannot run in the build machine. Do them on one mid-range Android
phone and one small phone. Write the result next to each line.

## Install

1. Open the Actions tab, **Android bundle**, newest green run on `main`:
   <https://github.com/mindoblivion/eldmere-rpg/actions/workflows/android.yml>.
   Download the artifact from that run:
   - with all four signing secrets: `eldmere-release-aab-<code>` (production
     signed AAB for Google Play, signed release APK for the Amazon Appstore /
     Fire tablets, and the R8 mapping); or
   - without them: `eldmere-release-rehearsal-NOT-FOR-PLAY-<code>` (disposable
     key, for a smoke test only; never upload it to Play).
   Artifacts expire after 14 days (rehearsal, debug) or 30 days (signed), so
   always take the newest green run. Do not bookmark an artifact id or copy a
   version code from an old note.
2. Open the app. The screen must stay in landscape.
3. Record the installed `versionName` and `versionCode` from the tested
   artifact. The local Gradle default is 1.1.0 (103); the workflow builds at
   `max(run number + 100, 104)`, so use the exact artifact version and check it
   is greater than the last Play upload.

## Speed and heat

4. Turn on **Options → Display → Show FPS: ON**.
5. Walk around Starter Isle, then Brindle, then the Ember Caves.
6. Write the fps and the p95 ms at each place. Target is 60 fps, p95 under 18 ms.
   (The build machine measures the same five zones headless with
   `npm run test:perf`; see RELEASE.md for today's numbers.)
7. Touch the back of the phone after 10 minutes. It must not feel hot.

## Read and reach

8. In daylight, read the smallest labels: OBJECTIVE, quest rows, tab labels.
9. Tap every top action, every bottom tab, and every row in the "More" drawer.
10. Check that no button sits under another button at 640x360.

## Android Back

11. Open an NPC dialog, press Back once: only the dialog closes.
12. Open Options (or a bottom tab panel), press Back once: only that panel closes.
13. In the world, press Back: the "Leave Eldmere?" pause card appears.
    **Keep playing** returns to the game. **Save and exit** closes the app;
    open the app again and the hero is there.

## Save safety

14. Play for 2 minutes, then press Home. Open the app again. Progress must stay.
15. Open **Settings → Save**. Read the save line (name, combat, size, backup).
16. Press **Copy diagnostics** and paste it into a note. It must paste.
17. Swipe the app away from the task switcher. Open the app again. Progress must stay.
18. Export the save file, delete the save, then import the file. The hero must return.

## Sound

19. Tap once on the title screen. Music must start.
20. Mute, close the app, reopen. The game must stay muted.
21. Check that NPC voices play only when **NPC Voices** is on.
22. Press Home while music plays: the music must stop and resume on return.

## Motion and colour

23. Set **Reduce Motion: ON**. Tree sway, bobbing and rising damage numbers must stop.
24. Open the Treasure Album. Rarity shows a colour and a word (COMMON, RARE, ...).

## Record

| check | phone 1 | phone 2 |
|---|---|---|
| landscape locked | | |
| fps Starter Isle / Brindle / Ember Caves | | |
| p95 ms | | |
| heat after 10 min | | |
| smallest label readable in daylight | | |
| every button tappable | | |
| Back closes dialog / panel, pause card works | | |
| Save and exit closes the app, hero kept | | |
| save after Home | | |
| save after task kill | | |
| export and import save | | |
| music starts on first tap | | |
| music stops in the background | | |
| queued SFX cancelled on background / mute | | |
| mute remembered | | |
| reduce motion works | | |


## Music, sound effects and particles

25. Confirm the original title music begins after the first tap and transitions to exploration, combat and boss themes at the correct gameplay states.
26. Confirm music stays quieter than combat SFX, NPC voices and UI feedback; verify mute, volume persistence, loop seams and no duplicate playback after resume.
27. Trigger weapon hits, enemy defeats, level-ups, loot and boss abilities; confirm punchy SFX and particles remain synchronized with events.
28. Test reduced-motion/low-quality settings during dense encounters; particles must remain bounded and frame pacing must remain stable.
29. Trigger multi-note combat/UI sounds (special attack, boss phase change, quest fanfare), press Home before their full sequence finishes, then reopen; no delayed part of the old sound may fire after resume.
30. Repeat quick background/foreground transitions during combat; new sounds must work normally after return, with no stuck or duplicate audio.
31. Trigger a multi-note sound, mute or set SFX volume to zero before it finishes, then unmute/raise volume; no remainder of the old sound may replay.
