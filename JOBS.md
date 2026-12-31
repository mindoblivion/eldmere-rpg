# Job board — visual appeal and the road to Google Play

The user asked for a sharper-looking game: assets, meshes, buildings, UI and HUD.
This file gives every specialist real jobs. Take one job per wave. Each job has
a done-check, so nobody guesses when it is finished.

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

---

# Job board — Heartwood layer (PLAN.md, 2026-12-28)

This part turns the attached `PLAN.md` (Heartwood-inspired offline MMO-lite
layer) into owner jobs with done-checks. Slices stay in the plan's order
(0 → 6). Each slice is add-only on saves, keeps the offline/no-gacha rules,
and updates counts in the same change.

## Review notes on the plan (head dev, 2026-12-28)

The plan is a good layer, not a rewrite. It keeps the light-vs-gloom
identity, the 27 skills, the 21 quests and the offline save. These points
need a call before code depends on them:

1. **Pity does not exist in the data yet.** Drop tables carry plain `chance`
   only. Slice 0 must print the true odds, never a pity promise. Pity
   counters arrive with saved state in Slice 1 (boss mats) and Slice 4
   (cosmetics), each with a sanitizer and a test.
2. **G1 (T1 in ≤30 min) already passes.** The tutorial gives smelt + bronze
   dagger in the first minutes. The useful guard is the next step: T2 iron
   (or the Slice 1 Forge tier) within the first hour. Keep G1, add a T2
   timing line to the probe.
3. **Masterwork "1 bonus affix" and the 12-affix pool come from §2.4.**
   Slice 0 prints quality odds only. Affix effects land with the tier work
   in Slice 1; do not print an effect that does nothing.
4. **Journal tabs are full at 640 wide.** Seven tabs already scroll on a
   small landscape screen. An eighth "Works" tab needs a short-screen rule
   (scroll row or shorter labels). hud owns the fit check.
5. **Art budget.** Wayfarers are humanoid canvas figures (procedural), not
   PNG files, so 8–12 of them cost no art budget. Keep new PNG props at
   zero in Slice 2 unless a device verdict asks for a raise (D9).
6. **Skill guide text in `eldmere-swarm` is stale.** It says 8 quests, 20
   codex entries, 291 Spanish keys and partial Spanish. The repo is English
   only with 21 quests, 28 lore codex entries and 13 Boss Codex bosses.
   Trust the data and `test:release`.
7. **Pacing numbers are targets.** The Slice 0 harness prints measured
   values and marks guards that cannot be measured yet as OPEN, not green.
8. **Defaults D1–D12 are taken as written** (autopilot), except D5 stays (a)
   unless a probe fails. Walter can still change any call.

## Slices and owners

| Slice | Job | Owner | Done-check |
|---|---|---|---|
| 0 | `web/src/loops.ts`: Forge/Grove/Hearth loops from real recipes, recipe cards (owned/needed, skill req, XP, output, ingredient zones), next unlock per skill | systems | module tests/checks pass; every input id exists in items/zones |
| 0 | `web/src/quality.ts`: Plain/Fine/Masterwork odds (80/18/2 at req → 45/42/13 at req+20), pity rule, multipliers | balance | `test:balance` pins anchors, sum 100, monotonic odds |
| 0 | Journal "Works" tab: three loop columns, locked recipes greyed, recipe cards, drop-table section | systems + hud | opens at 860x400 and 640x360, no clipped tab |
| 0 | `web/src/dropTables.ts`: every mob/boss drop printed with true chance %, no fake pity | locale | rows match `COMBAT_NPCS` drop tables exactly |
| 0 | `web/tests/plan-guards.ts`: G1–G10 audit table (measured / OPEN), wired into `test:all` | qa | `npm run test:plan-guards` exits 0 and prints all ten guards |
| 0 | HUD entry to the Works tab, day-one next-unlock hint | hud | 9 px floor, 44 px targets, landscape fit |
| 1 | Brindle outskirts band 1–10, Forge loop to T2, tools as gear, Q1–Q3, Hearth Wisp offering summon | systems, balance, canvas, hud | fresh hero crafts T1 ≤30 min, first summon ≤60 min |
| 2 | 8–12 NPC wayfarers, order/commission board, price drift, crates, Q5 Circle join | systems, canvas, balance, hud, locale | Brindle feels lived-in, perf rail holds, save round-trip |
| 3 | 3 companions, Grove/Hearth loops to T4, skill quests, wardrobe/dyes, festival 1 | all | solo-clear with companion scaling printed |
| 4 | T5–T7 tiers, Gloom nodes, Codex pity tables, mastery 50/75/99, records + guestbook | balance, systems, qa | G3/G4/G8 pass, pity counters visible |
| 5 | Cindervale hub, hauling prices, Q9, weekly ledger + affix week | systems, balance, locale | haul loop optional and profitable (G7) |
| 6 | Circle Elder capstone, festival 2, milestone journal, pacing pass, listing refresh | all | G1–G10 green, device verdict |

No Slice 0 canvas job: Slice 0 changes no drawn world. canvas starts with the
band-1 families and zone props in Slice 1.

## Wave P1 (this wave) — Slice 0 Foundations

Owners and files are fixed. Do not edit another owner's files. No commits.
Do not run `npm run build` (head dev builds once at the end). Typecheck with
`npx tsc --noEmit`; tests bundle with esbuild to their own `dist-test` file.

- **systems** — `web/src/loops.ts` (new), `web/src/Dialogs.tsx`: pure loop
  module and the journal "Works" tab (recipes + drop tables from
  `dropTables()`).
- **balance** — `web/src/quality.ts` (new), `web/tests/balance.ts`:
  `qualityOdds(reqLevel, skillLevel)`, `QUALITY_PITY_CRAFTS = 10`,
  `qualityMultiplier(quality)`, `pityText(craftsWithoutFine)`; tests.
- **hud** — `web/src/Hud.tsx`: HUD button to open the journal at `"works"`,
  short-screen fit, 9 px text floor, 44 px targets.
- **locale** — `web/src/dropTables.ts` (new): `dropTables()` view model of
  every `COMBAT_NPCS` drop table, sorted by combat level, true chance %.
- **qa** — `web/tests/plan-guards.ts` (new), `web/package.json`: G1–G10
  audit table printed honestly, script wired into `test:all`.
- **canvas** — no file this wave.

### Data gaps found by `test:works-data` (2026-12-28)

The Works cards tell the truth ("No known source") for two ingredients that
the game itself never hands out. Close them in Slice 1, do not hide them:
- **Willow Logs**: `RESOURCES.willow_tree` exists, but no zone holds a willow
  tree. Two recipes need the logs: `fletch_willow_shafts` (Fletching 30) and
  `saw_plank_teak` (Construction 35, in `WORKBENCH_PLANK_RECIPES`).
- **Limpwurt Root**: needed by `brew_super_strength` (Herblore). No node,
  crop, shop stock or drop table gives it.
The test allowlists exactly these three ingredient rows, so any new
"No known source" ingredient fails the run.

## Wave P2 — Slice 1 status (2026-12-28)

Done locally, release gate green on commit ee0fd60 + working tree:
- **Band 1–10 Brindle outskirts**: Bramble Hare, Lantern Moth, Old Brambleback
  (elite), Hearth Wisp (summon-only mini-boss, not Boss Codex), plus copper
  and tin rocks and a willow tree in Brindle. Canvas draws all four new
  foes procedurally (glow on moth/wisp, elite scale, name labels).
- **Forge loop to T2**: 8 anvil recipes (`SMITHING_RECIPES`), Bronze T1 at
  Smithing 5–10 and Iron T2 at 15–17, Bronze Sword kept by Q3. Iron T2
  gear (scimitar, platebody, platelegs) now needs Defence/Attack 15.
- **Tools as gear**: Bronze/Iron pickaxe and axe are craftable; +5% / +10%
  bonus yield rolls in `tick.ts` and prints on the item card.
- **Q1–Q4**: A Lantern for the Road, Ore and Oak, Your First Blade, The
  Offering (Town Guard, side class, 0 Oath Points → total stays 40).
  Counts now 25 quests (8 story + 17 side), 298 items. README, LISTING and
  the promo caption are updated.
- **Offering summon**: `web/src/offerings.ts` + engine hooks. Craft a Hearth
  Wisp Offering (cooked chicken + lantern moth wing + oak vessel), stand
  within 3 tiles of Brindle's shrine, call the wisp; it never respawns and
  always drops the Hearth Wisp Ember. Add-only `player.offering` save field
  with sanitizer and round-trip tests.
- **Tests**: `test:slice1` (69 checks) joined `test:all`; `test:works-data`
  updated (Forge 12, Grove 16, Hearth 17 cards); balance probe 128 checks;
  release test green. Gate: art, typecheck, build, test:all, test:perf pass.

Open notes for later slices:
- Promo PNGs were not regenerated (the generator needs PIL, absent here).
- Works scroll body is very long at 640x360 (~9,285 px); DONE 2026-12-28: sticky
  Forge / Grove / Hearth / Offerings jump row added at the top of the Works tab
  (4 buttons, 44 px tall, tab button style; checked at 640x360).
- Real device verdict and genuine screenshots stay Walter's gates.
- Slice 1 changes are committed on branch freebuff/a75bbdaba95340a2b1f104c2.
