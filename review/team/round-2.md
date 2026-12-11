# Round table — what each specialist should hear

Written by the head developer for the next team wave. Read with `TEAM_BRIEF.md`.
The goal is one sentence: a top-tier offline RPG that ships on Google Play.

## The one thing nobody saw in wave 1

The Android build is **landscape-locked** (860x400, or 640x360 on a small phone).
The whole HUD wave was tuned for portrait 320-430. In the shipping shape the top
action row wrapped to three lines and covered the world. That is now fixed in
`Hud.tsx` with a `short` flag (`vh < 520`) and a fixed, scrolling row width.

**Lesson for every specialist: judge your work in landscape 860x400 first.**

## Notes to each specialist

### balance
Your tip table now reads the real stat blocks, and that is the right shape.
But the numbers are the desktop numbers: Grimjaw 45, Magmaw 100. On a 640x360
screen with 7px labels the player cannot read a threat level mid-fight. Next:
make the advice line short enough for one row, and check that the first-hour
curve (Act 1 -> Ember Caves) still holds when a player fights with the thumb
stick and no keyboard.

### hud
The portrait work was careful, and the `tiny` rules hold. Landscape broke it:
the action row is now one scrolling line, but at 640 the last button is cut
mid-word ("Recon..."). Next: a deliberate cut for short screens, for example
keep the first six actions and move the rest behind the tab drawer. Also raise
the smallest font (7px) or the game will read as a prototype on a real phone.

### canvas
Label staggering works in portrait; in landscape the world is wider, so fewer
labels collide. The real risk is cost: the shipping device is a mid-range
Android in a WebView. Next: confirm the draw loop allocates nothing per frame,
and cap `devicePixelRatio` at 2. A 3x DPR phone must not drop frames.

### systems
The riddle fix is real (entity steps need distance 2, and `clueText` finally
renders). The first ten minutes are still the weakest part: the hero starts on
Starter Isle with a quest bar that says "Speak to the guide". Next: make each
tutorial step name the exact next action and reward, in one short line.

### locale
39 new keys, no duplicates. Long Spanish strings ("Probabilidad de esquivar")
fit the character sheet. Next: check them at 640x360 landscape, where the
dialog is narrower, and keep the declared "partial Spanish" wording in the
settings note.

### qa
26 checks, all honest. Nothing covers the shipping shape. Next: add a check
that no HUD row can exceed its parent width (a unit test on the layout maths),
and keep the counts in `LISTING.md` in sync: 8 quests, 20 codex entries, 27 QP.

## Still blocking a Play Store release

1. Text size and contrast on a real phone in daylight (7px gold on brown).
2. No performance number from a real Android device, only a desktop browser.
3. Clipped buttons at 640 wide (scrollable, but it looks unfinished).
4. No riddle, endgame or Act 5 screen has been seen by a human yet.
5. The signed AAB is built by CI; nobody has installed the current build on a phone.
