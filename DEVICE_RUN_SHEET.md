# Device run sheet — Eldmere: The Ninth Oath

One page for one phone. Use the newest green **Android bundle** run on `main`
for the build. Full step detail is in `DEVICE_TEST.md`. This sheet only reorders
it so the highest-risk checks come first (same order as the pinned plan in
`JOBS.md`). Write the answer on each line. Do not skip a block; a blank line is
a finding.

Phone: ____________________  Android: ______  Tester: ____________  Date: ________
Build artifact: ____________________  versionName/versionCode: ____________________

## A. Install and open (risk: the app does not run)

- [ ] The app opens and stays in **landscape**. Notes: ______________________
- [ ] Nothing is cut off at the edges or under the notch. Notes: ______________
- [ ] Turn on **airplane mode**. Close the app fully and open it again (cold
      start). It opens and the hero loads. yes / no: __________________________
- [ ] Stay offline in airplane mode for 10 minutes of play. No error, no blank
      screen, quests and saves still work. yes / no: _________________________

## B. Speed and heat (risk: unplayable on a real phone)

- [ ] Options → Display → **Show FPS: ON**.
- [ ] Walk Starter Isle → Brindle → Ember Caves. Write fps and p95 for each:

| place | fps | p95 ms | notes |
|---|---|---|---|
| Starter Isle | | | |
| Brindle (heaviest zone) | | | |
| Ember Caves | | | |

Target: 60 fps, p95 under 18 ms. Brindle is the verdict.

- [ ] Play 10 minutes, then touch the back of the phone. Hot? yes / no: ________
  Home button and task-kill saves are checked again in block C.
- [ ] Set Options → Display to **low quality** and **Reduce Motion: ON**. Start
      a dense fight (many enemies or particles). The game keeps stable pacing,
      particles stay few, and no frame spike is visible. yes / no: ____________
      Notes: ______________________________________________________________

## C. Save recovery (risk: losing the hero — stop-the-line)

- [ ] Play 2 minutes, press Home, reopen. Hero is still there. yes / no: ______
- [ ] Swipe the app away, reopen. Hero is still there. yes / no: ______________
- [ ] Settings → Save: read the save line (name, combat, size, backup): ________
- [ ] **Copy diagnostics** and paste it into a note. It pastes. yes / no: ______
- [ ] Settings → Save → **export** the save file.
- [ ] Settings → Save → **delete** the save. The hero is gone after reload. ____
- [ ] Settings → Save → **import** the file. The hero comes back with quests,
      oath points and skills as before. yes / no: __________________________
- [ ] Reopen once more after import. The hero did not vanish again. yes / no: ___
- [ ] (Optional, upgrade path) Install this build over the previous build with
      the same signing key. The old hero loads, no reset. yes / no / not tried: __

If the hero is lost, deleted then back, or changed: stop and report it at once.

## D. Read and reach (risk: unreadable or untappable in daylight)

- [ ] In daylight, read the smallest labels: OBJECTIVE, quest rows, tab labels.
      Readable? yes / no. Which is worst: ____________________________________
- [ ] Tap every top action, every bottom tab, and every row in **More**. Each
      one opens where you tapped. yes / no: __________________________________
- [ ] No button sits under another button at this phone's size. yes / no: _______

## E. Android Back (risk: stuck screen)

- [ ] NPC dialog open, Back once: only the dialog closes. yes / no: ____________
- [ ] Options or a bottom tab open, Back once: only that panel closes. yes / no: _
- [ ] In the world, Back: the "Leave Eldmere?" card appears. yes / no: _________
- [ ] **Keep playing** returns to the game. yes / no: __________________________
- [ ] **Save and exit** closes the app; reopen and the hero is there. yes / no: ___

## F. Sound (risk: audio stuck or missing)

- [ ] Tap once on the title screen: music starts. yes / no: ___________________
- [ ] Mute, close, reopen: the game stays muted. yes / no: _____________________
- [ ] NPC voices play only when **NPC Voices** is on. yes / no: ________________
- [ ] Press Home while music plays: music stops, and resumes on return. yes / no: _
- [ ] Trigger a multi-note sound (special attack, quest fanfare), press Home
      before it ends, reopen: no old part plays late. yes / no: _________________

## G. Motion and colour (risk: low)

- [ ] **Reduce Motion: ON**: tree sway, bobbing and rising damage numbers stop. _
- [ ] Treasure Album: rarity shows a colour and a word (COMMON, RARE, ...). _____

## H. Screenshots for the store (from this signed build, landscape)

Take 2 to 8 real phone shots: title/town, a fight, a dialog, the journal.
- [ ] Saved with the phone model and build version in the file name. ___

## Send back

- [ ] Filled sheet, diagnostics text, screenshots, and the one question below.

**Where did you get stuck or confused about what to do next?** _______________
______________________________________________________________________________
