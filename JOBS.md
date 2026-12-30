# Job board — visual appeal and the road to Google Play

The user asked for a sharper-looking game: assets, meshes, buildings, UI and HUD.
This file gives every specialist real jobs. Take one job per wave. Each job has
a done-check, so nobody guesses when it is finished.

## Next wave — do these in this order (pinned 2026-12-29)

The game is built. The bottleneck now is proof and reach, not volume. Work
these ten items in order. Do not start item N+1 while item N has an open
done-check, unless the item says it runs in parallel. A done-check is a
piece of evidence, not an intention.

1. **Real phone run (`DEVICE_TEST.md`, one-page sheet:
   `DEVICE_RUN_SHEET.md`).** No human has played this build on
   Android. Headless numbers prove nothing about daylight contrast, thumb
   reach, heat or WebView behaviour.
   Done: one mid-range phone (and a small phone if available) has the table
   filled in, with fps/p95 for Starter Isle, Brindle and Ember Caves, and the
   heat result after 10 minutes.

2. **Signed release build and green CI.** (Runs in parallel with 1.) Without
   the four signing secrets, CI only makes a NOT FOR PLAY rehearsal. Actions
   minutes reset 2027-01-01, so CI is billing-blocked before then.
   Done: the four secrets are set by Walter, the Android bundle run is green
   on `main`, the AAB is production-signed, and the R8 mapping step passed.

3. **Save safety proven on the device.** The delete/wipe/import/restore
   autosave fix has headless proof only, and save loss is a stop-the-line
   event.
   Done: on the signed build, Home-then-reopen, task kill, and export →
   delete → import all keep the hero; an install over the previous build with
   the production key loads the old save with no reset.

4. **Genuine phone screenshots replace the web captures.** The store images
   now show emoji boxes and some are labelled compositions, not device shots.
   Done: `store-assets/screenshots/` holds 2 to 8 real landscape captures
   from the signed build on a phone (≥1920×1080 preferred), no promo or
   headless image is used as a screenshot, and `store-assets/README.md` is
   updated to match.

5. **First ten minutes and the level wall.** A player who quits in minute five
   never sees the 16 regions or 13 Boss Codex bosses. The level 9→10 wall went
   from 63.6 to 14.7 minutes; confirm that with thumb-stick play.
   Done: `npm run test:first-ten` prints the ladder, the worst first-hour
   upgrade gap is under 8 minutes with stick-only input, and every tutorial
   step names the exact next action and reward in one short line.

6. **Readability measured, not guessed.** The text floor is 9 px, but nobody
   measured contrast, and gold on brown is the known weak spot.
   Done: the smallest HUD labels (OBJECTIVE, quest rows, tab labels) measure
   at least 4.5:1 contrast, and a daylight read of them on the phone (item 1)
   passes.

7. **Performance rail checked on hardware.** The cached ground layer halved
   Brindle's canvas ops headless; the rail must be confirmed on a device
   before more canvas work.
   Done: the five zone p95s are recorded from the phone in item 1, and Brindle
   p95 is at or under 18 ms on the mid-range phone. Only then decide if more
   canvas work is needed.

8. **Policy and Console forms settled.** Three open decisions: merged-manifest
   permissions on the signed AAB, VIBRATE versus zero-permission, and the
   contact email plus deletion wording.
   Done: `aapt2 dump permissions` output is pasted into `PLAY_POLICY_AUDIT.md`,
   the VIBRATE decision is written down, and policy, listing and test pack all
   name the same contact email and deletion text.

9. **Closed test opened only on the release candidate.** The 12 testers × 14
   days clock starts at the first rollout and cannot be restarted cheaply.
   Done: 14 to 16 testers are confirmed with the Google account emails, the
   feedback form link is filled in, Walter approved the exact tester text, and
   the rollout build is the same lineage that item 3 was tested on.

10. **Polish and feel last.** Fight feel, ambient life, arrival beats, the
    8-way rotation sheet (after a facing pick exists), the remaining Blender
    props, the 640-wide tab clip and the emoji boxes.
    Done: each change has its own done-check from the job list below, plus a
    visual check in landscape 860×400 and 640×360, and none of them changes a
    save format or a listing count without the matching test update.

Not now: new regions, systems or modes. Volume is not the bottleneck.

## Tools on this machine (checked 2026-12-11)

| tool | available | note |
|---|---|---|
| Blender | **yes** | 5.3.1 headless, as the `bpy` module. See `tools/README-blender.md`. |
| ImageMagick, ffmpeg, Python PIL | **no** | not installed |
| Node 24 | yes | can bundle, can write PNG bytes with `zlib` |
| Vite dev server | yes | `npx vite --host 0.0.0.0 --port 3000` |
| `generate_image` | yes | gives JPEG only, so no transparency |
| existing prop sprites | yes | `web/src/assets/props/*.png`, painted 3D style |

### What this means for Blender work

Blender runs here now, headless on the CPU. `apt-get` still fails (no root), so
it was installed as the `bpy` module with a standalone Python 3.13 and local X
libraries. A 512 px prop renders in about 10 seconds. The game already has the
receiving end: `PROP_DEFS` in `GameCanvas.tsx` loads a PNG, takes an anchor and
a width in tiles, and draws a contact shadow. The pipeline is:

1. Model the prop or building in Blender (low poly, bevels, one 2-tone palette).
2. Camera: orthographic, looking down at about 55 degrees, no perspective.
3. Render 512x512 PNG with a transparent film, Filmic off, studio 3-point light.
4. Trim the alpha, then record `anchorX`, `anchorY` (the ground contact point as
   a fraction of the image) and `drawWidthTiles`.
5. Save to `web/src/assets/props/<name>.png`, add the entry to `PROP_DEFS`.
6. Done-check: the prop sits on the tile with its shadow, at 100 % and 50 % zoom,
   in landscape and portrait.

Render with `art/blender/render_prop.py`. It writes to `art/blender/out/` by
default; add `--out web/src/assets/props` only for a render that is ready to
ship. A test render once overwrote the shipped barrel, so this guard is real.

### Shipped with Blender

- `street_lamp`, `well_stone`, `hand_cart`, `signpost` and `campfire` are real
  renders. Their `PROP_DEFS` anchors come from `measure()` in
  `render_prop.py`, not from hand tuning.
- Starter Isle: lamp (10,9), lamp (8,15), well (12,16), signpost (8,13),
  hand cart (11,17), campfire (12,14). Brindle: lamp (18,13), lamp (22,13),
  well (18,20), signpost (18,18), hand cart (22,17), campfire (11,9).
- Lamps and the campfire carry a `glow` value: a warm pool of light on the
  ground, so the lamp reads as a guide and not only a decoration.
- `add_box()` in `render_prop.py` takes the FULL size, but a cube is scaled by
  half of it, so the visible box is half the number you pass. Check the render
  before you trust a measurement.
- The game is **English only**. `i18n.ts` returns the English string, the
  Spanish dictionary is gone, and an old save that still says `"es"` loads as
  English. The Language row is removed from the settings screen.

Next Blender job: the 8-way rotations. The drawing code is a single billboard,
so rotations need a sprite sheet and a facing pick before the art is worth
rendering.

Blender files go in `art/blender/` (new folder) and stay out of `web/dist`.

## Jobs by specialist

### hud — the frame the player lives in

1. **Panel set.** Nine-slice a parchment-and-gold frame as CSS gradients plus
   one small PNG corner ornament. Apply it to every drawer, dialog and tooltip.
   Done: no panel uses a plain flat fill; text contrast is measured at 4.5:1.
2. **Icon set.** Replace emoji tab icons with one 24 px stroke icon set (sword,
   bag, book, star). Done: every tab has an icon, all the same stroke weight.
3. **Text floor.** No HUD text below 9 px on any screen. Done: a screenshot at
   640x360 and 360x640 shows every label readable.

### canvas — the world

4. **Building pass.** Give every building a 3-tone roof, a wall shadow and a
   chimney. Done: a town screenshot shows five buildings that read as different.
5. **Ground detail.** Scatter grass tufts, stones and flowers with a seeded
   random, cheap and once per tile. Done: no visible repeating checker.
6. **Prop sprites.** Render 8 new props in Blender (well, fence, cart, signpost,
   hay bale, lamppost, sack, pot, log pile) through the pipeline above.

### systems — what makes the world feel alive

7. **Ambient life.** Birds, chimney smoke, a cat that walks a path. Done: three
   ambient actors run with no frame cost when off screen.
8. **Arrival beats.** First entry into a zone: name card, one line of mood, one
   sound. Done: every region has a card (16 regions today).
9. **Interaction feedback.** Hover and tap highlight on every interactable,
   plus a footstep puff. Done: every NPC and prop reacts on touch.

### balance — feel, not just numbers

10. **Fight feel.** Hit stop, screen shake capped at 3 px, damage number scale by
    hit size. Done: a fight records 3 distinct feel beats.
11. **Reward pacing.** First hour gives one visible upgrade every 4 minutes.
    Done: a seeded path test prints the upgrade times.
12. **Threat read.** One short advice line per boss, 40 characters or fewer.
    Done: the balance test fails on a longer line.

### locale — the words on screen

13. ~~Spanish visual pass~~ — superseded: the game is English only. Instead:
    every dialog, tooltip and button checked at 640x360 in English.
    Done: no clipped word in the screenshots.
14. **Name fit.** Item and NPC names get a short form where the long one
    breaks a card. Done: no ellipsis inside a card body.
15. **Listing copy.** Store title, short description and feature lines, EN only.
    Done: `LISTING.md` holds the copy and `test:release` verifies its counts.

### qa — the gate

16. **Visual regression set.** 6 fixed screenshots (title, town, fight, dialog,
    shop, landscape HUD) with a size and a hash. Done: a diff script reports a
    changed screen.
17. **Device matrix.** 640x360, 860x400, 360x640, 320x568, 430x860, tablet.
    Done: a checklist row per size, all green.
18. **Release gate.** One script that runs typecheck, build, both tests and the
    screenshot set. Done: one command, one exit code.

## Do these first (no Blender needed)

- Job 3 (text floor) and job 1 (panel set) — pure CSS, big perceived jump.
- Job 5 (ground detail) — seeded scatter, no assets.
- Job 10 (fight feel) — hit stop is a few lines in the render loop.
- Job 16 (visual regression) — gives the team eyes for every later job.

## Shipped in this wave (head dev)

- New painted title art, `web/src/assets/title_bg.jpg`, shown at 0.5 opacity
  with `objectPosition: center 70%` so a tall phone keeps the village in frame.
  **Done:** re-encoded at 1200 px wide, 1.2 MB to 93 KB.
- All props are WebP now: 1.1 MB of PNG became 250 KB. Total game art is 365 KB,
  and `npm run test:release` fails if it passes 1.5 MB.
- Opening measured with the real tick loop: first item at 0.1 min, tutorial done
  at 0.7 min, first story quest at 0.7 min, combat level 10 at 63.6 min. The
  level 10 wall is the one pacing fact to act on.
- Frame time measured at 860x400: 59-60 fps, 16.7 ms average, p95 17-18 ms on
  Starter Isle. Brindle was not measured.
- Landscape title card: at 860x400 the card now scrolls and the play button
  sticks to its bottom edge, so the first screen always shows a way in.
- **Open:** at 640x360 the card still starts below the fold on this machine.
  The media query did not match there; check it again on a real device.

## Order for the next three waves

Wave A: jobs 3, 5, 16. Wave B: jobs 1, 4, 10. Wave C: jobs 7, 8, then the
rotation sprite sheet. Job 6 (props) is done for cart, signpost, campfire, well
and lamp; a fence, hay bale, sack, pot and log pile remain.

## Wave 4 (head dev, solo — the swarm subagents are unavailable)

- **Early combat XP.** Below combat 20 a hit teaches 4x XP. The probe measured
  63.6 minutes from combat 9 to 10; after the change it is 14.7 minutes, and the
  first hour now shows 23 upgrades with a worst gap of 7.6 minutes. Quest
  rewards are not boosted. `npm run test:first-ten` prints the ladder.
- **Text floor.** Every text style below 9 px in the HUD, dialogs, chat, settings,
  character sheet and title screen is now 9 px. Tab labels no longer shrink
  into the next button. Tighter padding, a 2 px gap and the short labels POH
  and CoX make all 13 quick-action tabs fit at 860x400 with no scrolling
  (row 718 px of 718, Records ends at 707). Checked in a true-size frame.
- **640x360 title.** The play button sat 17 px below the fold even when fixed.
  The fields now scroll inside the card and the button stays in flow. Checked in
  a real 640x360 viewport: button bottom 351 of 358.
- **Save version.** Saves carry `saveVersion: 2`; a save without the field is
  version 1.
- **Error log.** `errorLog.ts` keeps the last 20 errors in localStorage and
  Settings > Save can export them. The game sends nothing, so this is the only
  crash report a player can give.
- **Act 3 branch.** The Ninth Lantern asks how it is lit: prayer (Lantern
  Keepers) or steel (Iron Vow). The choice blocks hand-in and grants standing.
- **Rotation pipeline.** `art/blender/render_rotations.py` renders 8 yaws and
  packs a 4x2 sheet. It is art only: the canvas still draws one billboard, so a
  facing pick has to come first.

## Checks that cover the release

| script | what it proves |
|---|---|
| `npm test` | quests, saves, old saves, data guards |
| `npm run test:balance` | boss tips and pacing numbers |
| `npm run test:first-ten` | opening milestones and the first-hour upgrade ladder |
| `npm run test:release` | listing counts, store art, Android settings, size |

`RELEASE.md` holds the steps no script can check: the phone, the signed bundle
and the Play Console forms.
