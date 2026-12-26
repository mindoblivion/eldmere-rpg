# License ledger — Eldmere: The Ninth Oath

| Asset / module | Source | License | Where used |
|---|---|---|---|
| Store icon, feature graphic, lantern-sigil sprite (store-assets/) | Original procedural art by Pip for Walter Scott / Phatass (generate_eldmere_art.py, generate_lantern_sigil.py; Pixelorama v1.2.4, MIT tool) | Original work, free for commercial use in Eldmere | Play listing; launcher mipmaps derived from store icon |
| Noto Serif Display / Noto Sans (rendered into feature graphic) | System fonts | SIL Open Font License 1.1 (no attribution required in image) | store-assets/feature-graphic-1024x500.png |
| Store promo refresh 2026-12-25 (feature graphic + promo-01..04) | Original procedural art by Pip for Walter Scott / Phatass (store-assets/generate_store_promo.py, Pillow HPND; oxipng 9.1.5 MIT build tool only) | Original work, free for commercial use in Eldmere; fonts Noto Serif Display / Noto Sans SIL OFL 1.1 | Play listing key art + promo (headless compositions, not device screenshots — see store-assets/README.md) |
| title_bg.jpg | Existing repo-owned painting; village sign repainted 2026-12-13 (it read "ELDORIA", now "ELDMERE / THE NINTH OATH"; lettering rendered in Noto Serif Display, SIL OFL 1.1, no font file ships), re-encoded 1200px progressive JPEG q82. Stray wrong-game copies removed the same day: `web/public/title_bg.jpg` ("Legend of the Dragon's Keep") and the two unreferenced `app/src/main/res/drawable/` title copies. | Original / repo-owned | web/src/assets/title_bg.jpg (StartupScreen) |
| Lucide icons | — | ISC (approved by Walter 2026-12-09) | **Not used** in this placement set (0 imports); no attribution obligation. If added later, ISC requires including the copyright/permission notice. |
| React / React DOM | npm | MIT | web bundle |
| AndroidX core / webkit | Google Maven | Apache 2.0 | Android app (AppCompat + core-ktx removed 2026-12-09) |

No CC BY-NC / NonCommercial / NoDerivatives / GPL material in the shipped game.

## CC0 prop sprites (wired 2026-12-09, Walter approved)

14 pre-rendered isometric sprites in `web/src/assets/props/` (shipped as .webp), derived from
Quaternius Fantasy Props MegaKit Standard (https://quaternius.itch.io/fantasy-props-megakit),
verified CC0 1.0 both on the pack page and in its `License_Standard.txt`.
Attribution not required; courtesy credit: Quaternius (quaternius.com).
Caution: Quaternius licensing is mixed since QAL v1.0 — only packs whose own
page says CC0 may be taken; do not generalize to other kits without re-checking.

| Sprite | Source model | License | Where used |
|---|---|---|---|
| barrel.webp | Barrel.gltf | CC0 1.0 | Starter Isle / Brindle dressing |
| crate_wooden.webp | Crate_Wooden.gltf | CC0 1.0 | Starter Isle / Brindle dressing |
| chest_wood.webp | Chest_Wood.gltf | CC0 1.0 | Starter Isle / Brindle bank |
| stall_empty.webp | Stall_Empty.gltf | CC0 1.0 | Starter Isle / Brindle general store |
| anvil.webp | Anvil.gltf | CC0 1.0 | Starter Isle / Brindle weapon shop |
| weapon_stand.webp | WeaponStand.gltf | CC0 1.0 | Starter Isle / Brindle weapon shop |
| workbench.webp | Workbench.gltf | CC0 1.0 | Starter Isle / Brindle weapon shop |
| bench.webp | Bench.gltf | CC0 1.0 | Starter Isle / Brindle plaza |
| table_large.webp | Table_Large.gltf | CC0 1.0 | Starter Isle / Brindle guildhall |
| bookcase.webp | Bookcase_2.gltf | CC0 1.0 | Starter Isle / Brindle guildhall |
| cauldron.webp | Cauldron.gltf | CC0 1.0 | Starter Isle / Brindle kitchen |
| dummy.webp | Dummy.gltf | CC0 1.0 | Starter Isle / Brindle guildhall |
| coin_pile.webp | Coin_Pile.gltf | CC0 1.0 | Starter Isle / Brindle bank (ground loot, 6x scale) |
| potion.webp | Potion_1.gltf | CC0 1.0 | Starter Isle / Brindle kitchen (ground loot, 4x scale) |
| NPC voice lines (27 OGG, 1,170,951 B) | Generated offline, Piper v1.2.0 pinned (MIT build tool only; piper ≥1.3 is GPL) | Generated audio; voices public domain (en_US-john-medium LibriVox PD, en_US-ljspeech-medium LJ Speech PD) | web/public/audio/voice/, played by web/src/npcVoice.ts on dialogue open |

No CC BY-NC / NonCommercial / NoDerivatives / GPL material in the shipped game.

## Mesh-wave prop sprites (wired 2026-12-11)

6 isometric sprites in `web/src/assets/props/`, re-rendered in Blender 5.2.3
from original procedural models authored by Pip for Walter (mesh-wave
2026-12-11; lantern shrine / market stall / oath stone / village well use the
blender-wave2 mat2 PBR variants). Original work, free for commercial use in
Eldmere; no attribution required. The source GLBs (incl. the animated lantern
shrine) are not shipped: the game is a 2D canvas renderer with no GLB loader.

| Sprite | Source model | License | Where used |
|---|---|---|---|
| lantern_shrine.webp | prop_lantern_shrine_mat2.glb | Original work | Starter Isle, flanking the altar |
| oath_stone.webp | prop_oath_stone_mat2.glb | Original work | Starter Isle, flanking the altar |
| market_stall.webp | prop_market_stall_mat2.glb | Original work | Brindle, by the general store |
| village_well.webp | prop_village_well_mat2.glb | Original work | Brindle, by the chapel |
| clue_casket.webp | prop_clue_casket.glb | Original work | Brindle graveyard |
| lantern_signpost.webp | prop_signpost.glb | Original work | Brindle south gate |

## Blender prop sprites (original renders, art/blender/render_prop.py)

5 isometric sprites in `web/src/assets/props/`, rendered in Blender from
original procedural models (see `JOBS.md` "Shipped with Blender"). Original
work, free for commercial use in Eldmere; no attribution required.

| Sprite | Source | License | Where used |
|---|---|---|---|
| street_lamp.webp | render_prop.py procedural model | Original work | Starter Isle / Brindle dressing (glow) |
| well_stone.webp | render_prop.py procedural model | Original work | Starter Isle / Brindle dressing |
| hand_cart.webp | render_prop.py procedural model | Original work | Starter Isle / Brindle dressing |
| signpost.webp | render_prop.py procedural model | Original work | Starter Isle / Brindle dressing |
| campfire.webp | render_prop.py procedural model | Original work | Starter Isle / Brindle dressing (glow) |

## Kenney CC0 prop sprites (wired 2026-12-13)

9 isometric sprites in `web/src/assets/props/` (80,860 B total, shipped as
.webp), rendered in Blender 5.2.3 from Kenney pack GLBs at the GameCanvas
camera convention (per-prop scale applied before rendering; anchors
measured from rendered alpha). Downloaded from the official pack pages
via kenney.nl signed download links; CC0 verified on each pack page and
in each zip's `License.txt`. Attribution not required; courtesy credit:
Kenney (www.kenney.nl). The source GLBs are not shipped: the game is a
2D canvas renderer with no GLB loader. Archive SHA-256s are recorded in
the staging ledger (`~/workspace/assets-cc0/LEDGER.md`).

| Sprite | Source model | License | Where used |
|---|---|---|---|
| kenney_gravestone_round.webp (8,110 B) | Graveyard Kit 5.0 gravestone-round (kenney.nl/assets/graveyard-kit) | CC0 | Brindle graveyard x2 |
| kenney_gravestone_cross.webp (7,378 B) | Graveyard Kit 5.0 gravestone-cross | CC0 | Brindle graveyard |
| kenney_coffin.webp (9,154 B) | Graveyard Kit 5.0 coffin | CC0 | Brindle graveyard |
| kenney_candles.webp (9,698 B) | Graveyard Kit 5.0 candle-multiple | CC0 | Brindle graveyard (glow, non-blocking) |
| kenney_pine_crooked.webp (8,854 B) | Graveyard Kit 5.0 pine-crooked | CC0 | Brindle graveyard |
| kenney_crypt_small.webp (12,318 B) | Graveyard Kit 5.0 crypt-small | CC0 | Brindle graveyard |
| kenney_hay_bale.webp (9,276 B) | Graveyard Kit 5.0 hay-bale | CC0 | Starter Isle / Brindle barn |
| kenney_mushrooms.webp (8,584 B) | Nature Kit 2.1 mushroom_redGroup (kenney.nl/assets/nature-kit) | CC0 | Brindle farming patches (non-blocking) |
| kenney_oak.webp (7,488 B) | Nature Kit 2.1 tree_oak | CC0 | Starter Isle / Brindle north |

## CC0-pack prop sprites (wired 2026-12-13)

8 isometric sprites in `web/src/assets/props/` (128,326 B total, shipped
as .webp), rendered in Blender 5.2.3 at the GameCanvas camera convention
(per-prop scale applied before rendering; anchors measured from rendered
alpha + footprint centre). Sources are free Standard tiers only; paid
Pro/Source/EXTRA tiers were not taken. Attribution not required;
courtesy credits: Quaternius (quaternius.com), Kay Lousberg
(www.kaylousberg.com). The source models are not shipped: the game is a
2D canvas renderer with no GLB loader.

| Sprite | Source model | License | Where used |
|---|---|---|---|
| cc0_wagon.webp (25,320 B) | Quaternius Medieval Village MegaKit Standard Prop_Wagon (quaternius.itch.io/medieval-village-megakit; zip 161,003,471 B, sha256 `e60dea67c10f30dccccfbff92a7933f5ea5cfe99be0e2a0fa5118cceabeec5c4`; CC0 on pack page + `License_Standard.txt` in zip) | CC0 1.0 | Brindle dock |
| cc0_wooden_fence.webp (20,696 B) | Quaternius Medieval Village MegaKit Standard Prop_WoodenFence_Single (same pack/zip as above) | CC0 1.0 | Starter Isle west x2 |
| cc0_bush_flowers.webp (21,288 B) | Quaternius Stylized Nature MegaKit Standard Bush_Common_Flowers (quaternius.itch.io/stylized-nature-megakit; zip 104,088,529 B, sha256 `298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9`; CC0 on pack page + `License_Standard.txt` in zip) | CC0 1.0 | Starter Isle west |
| cc0_flowers.webp (17,464 B) | Quaternius Stylized Nature MegaKit Standard Flower_4_Group (same pack/zip as above) | CC0 1.0 | Starter Isle cooking area (non-blocking) |
| cc0_rock.webp (6,014 B) | Quaternius Stylized Nature MegaKit Standard Rock_Medium_1 (same pack/zip as above) | CC0 1.0 | Starter Isle south-west |
| cc0_dead_tree.webp (14,572 B) | Quaternius Stylized Nature MegaKit Standard DeadTree_1 (same pack/zip as above) | CC0 1.0 | Brindle graveyard |
| cc0_bed.webp (17,614 B) | KayKit Dungeon Remastered 1.0 bed_decorated (github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0; tarball 6,312,130 B, sha256 `8e92aa460f5be4252dff0cf030f92846ab74b875ce4756076ecce75b5d0c9bee`; CC0 in pack `LICENSE.txt` + README) | CC0 | Brindle guildhall bunk |
| cc0_torch.webp (5,358 B) | KayKit Dungeon Remastered 1.0 torch_lit (same pack/tarball as above) | CC0 | Brindle weapon shop (glow) |

Caution: Quaternius licensing is mixed since QAL v1.0 — only packs whose
own page and in-archive license say CC0 may be taken (both MegaKits above
were verified both ways Dec 13 2026; QAL packs are not on the whitelist).

## Blender-refine prop sprites (wired 2026-12-13)

4 isometric sprites in `web/src/assets/props/` (44,376 B total, shipped
as .webp), rendered in Blender 5.2.3 from original procedural models at
the GameCanvas camera convention (ortho, 45° yaw, ~42° down, 512px,
Cycles 48; anchors measured from rendered alpha). Original work created
for Eldmere; no external assets, no attribution required. The source
models are not shipped: the game is a 2D canvas renderer with no GLB
loader.

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_trophy_cup.webp (11,760 B) | Original Blender model (trophy cup on marble pedestal, 808 tris) | Original work | Brindle Champions Guildhall |
| blender_banner_stand.webp (8,024 B) | Original Blender model (legion banner stand, 818 tris) | Original work | Starter Isle dock path + Brindle plaza |
| blender_amphora_cluster.webp (12,452 B) | Original Blender model (terracotta amphora cluster, 1,476 tris) | Original work | Starter Isle well + Brindle dock/kitchen |
| blender_scarecrow.webp (12,140 B) | Original Blender model (farm scarecrow, 840 tris) | Original work | Brindle wheat field |

## Blender wave2 prop sprites (wired 2026-12-18)

4 isometric sprites in `web/src/assets/props/` (65,232 B total, shipped
as .webp), rendered in Blender 5.2.3 from original procedural models at
the GameCanvas camera convention (ortho, 45° yaw, ~42° down, 512px,
Cycles 48; anchors measured from rendered alpha). Original work created
for Eldmere; no external assets, no attribution required. The source
models are not shipped: the game is a 2D canvas renderer with no GLB
loader.

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_mushroom_cluster.webp (17,904 B) | Original Blender model (toadstool cluster, 2,684 tris) | Original work | Starter Isle west grass + Brindle chapel north |
| blender_crystal_cluster.webp (10,456 B) | Original Blender model (essence crystal cluster, 600 tris) | Original work | Starter Isle altar row |
| blender_beehive.webp (17,158 B) | Original Blender model (straw skep beehive, 2,912 tris) | Original work | Brindle wheat field east |
| blender_fishing_rack.webp (19,714 B) | Original Blender model (fish-drying rack, 2,524 tris) | Original work | Starter Isle dock + Brindle dock |

## Blender wave3 prop sprites (wired 2026-12-19)

4 isometric sprites in `web/src/assets/props/` (69,060 B total, shipped
as .webp), rendered in Blender 5.2.3 from original procedural models
with procedural PIL albedo textures at the GameCanvas camera
convention (ortho, 45° yaw, ~42° down, 512px, Cycles 48; anchors
measured from rendered alpha), including a lantern-keeper NPC
character. Original work created for Eldmere; no external assets, no
attribution required. The source models are not shipped: the game is
a 2D canvas renderer with no GLB loader.

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_lantern_keeper.webp (13,698 B) | Original Blender model (hooded lantern-keeper NPC, 3,196 tris) | Original work | Starter Isle dock path + Brindle east plaza |
| blender_rune_gate.webp (20,228 B) | Original Blender model (standing-stone rune gate, 1,292 tris) | Original work | Starter Isle north grass + Brindle north-west |
| blender_alembic_still.webp (19,492 B) | Original Blender model (copper alembic still, 2,984 tris) | Original work | Starter Isle cooking area + Brindle west market |
| blender_rowboat.webp (15,642 B) | Original Blender model (wooden rowboat, 1,836 tris) | Original work | Starter Isle departure dock + Brindle dock |

<!-- art-pipeline:start -->
## Art inventory (generated — do not hand-edit)

Run `python3 scripts/art-pipeline.py --write` on a full checkout to
populate this section (see ART-BUDGET.md). Last verified on main
2026-12-25: `web/src/assets` = 847,245 B (827 KiB) after 2026-12-25 sweep + arena props (was 933,601 B) of the 1,572,864 B
(1.5 MiB) budget.
<!-- art-pipeline:end -->
## Blender arena-wave prop sprites (wired 2026-12-25)

5 isometric sprites in `web/src/assets/props/` (43,858 B total, shipped
as .webp), rendered in Blender 5.2.3 LTS (Cycles CPU, 384px, 48 samples)
from original procedural models in `art/blender/render_prop.py` at the
GameCanvas camera convention (ortho, 45° yaw, ~42° down; anchors
measured from rendered alpha). Shipped sprites are 320px WebP q82
(Pillow/libwebp, method 6; each ≤12 KB); the 384px PNG render sources
were oxipng 9.1.5 `-o 2` optimized (495,774 → 321,541 B) and are not
shipped. Original work created for Eldmere; no external assets, no
attribution required. The source models are not shipped: the game is a
2D canvas renderer with no GLB loader. Arena dressing also reuses the
already-ledgered banner/trophy/crystal/candle/gravestone/coin/torch/
bookcase/bed/bench sprites above — no new external assets.

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_arena_pillar.webp (6,496 B) | Original Blender model (fluted stone pillar, gold collar) | Original work | Boss/dungeon arena corners |
| blender_brazier.webp (8,840 B) | Original Blender model (iron tripod brazier, emissive flame; non-blocking, glow) | Original work | Boss flanks / arena approach |
| blender_throne.webp (10,952 B) | Original Blender model (stone throne, crimson cushion, gold finials) | Original work | Grimjaw / Chambers / Theatre boss stage |
| blender_dark_altar.webp (8,926 B) | Original Blender model (obsidian altar, violet crystal + candles; glow) | Original work | Dragon/Slayer/Shattered Gods/Sunken shrines |
| blender_portal_ring.webp (8,644 B) | Original Blender model (standing-stone portal ring, teal disc; glow) | Original work | Ember Caves / Chambers / Emberwilds / Shattered Gods |

NPC role gear (cook's ladle, banker's ledger/coin, captain's telescope/
anchor badge, tutor tools, villager outfits, chest badges) is original
procedural canvas drawing in `web/src/GameCanvas.tsx` — no assets.

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_boss_*.webp, blender_bloodfiend.webp, blender_fountain.webp, blender_herb_patch.webp, blender_egg_nest.webp (12 files, 167,950 B, Dec 26 2026) | Original Blender procedural models rendered Cycles CPU | Original work | Raid/Emberwilds bosses, bloodfiend, plaza fountain, herb patches, egg nest (replaces emoji) |
| blender_bloodfiend.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_graardor.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_mutadile.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_tekton.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_ulm.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_ursalor.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_venomara.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_verza.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_boss_zilyana.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_egg_nest.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_fountain.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_herb_patch.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |

| Sprite | Source | License | Where used |
|---|---|---|---|
| blender_portal_swirl/reward_chest/agility_course/cave_entrance/ferry_ship/gem_stall.webp (6 files, 67,078 B, Dec 26 2026) | Original Blender procedural models, Cycles CPU | Original work | Portals/exits, reward chests, agility, cave entrances, ferries, gem stall (replaces emoji) |

## Build tools adopted Dec 26 2026 (Walter; nothing of theirs ships)
sharp 0.35.6 (Apache-2.0), free-tex-packer-core 0.5.0 (MIT),
gltf-validator 2.0.0-dev.3.10 (Apache-2.0) — installed in
~/workspace/tools/art-tools, driven by scripts/art-tools.mjs.
axe-core (MPL-2.0, QA tool only, never shipped), meshoptimizer (MIT,
via gltf-transform), bundletool (Apache-2.0, AAB inspection) — see TOOLS.md.
| blender_portal_swirl.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_reward_chest.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_agility_course.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_cave_entrance.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_ferry_ship.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |
| blender_gem_stall.webp | Original Blender model Dec 26 2026 | Original work | Entity sprite replacing emoji |

| blender_museum_pedestal/deed_board/dimming_lantern_shrine/gloom_sight_eye/tree_patch/gloom_gate.webp (6 files, 92,836 B, Dec 26 2026) | Original Blender procedural models, Cycles CPU | Original work | Cottage museum, deed board, unlit shrine, gloom-sight relic, tree patch, gloom gate |
| blender_museum_pedestal.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
| blender_deed_board.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
| blender_dimming_lantern_shrine.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
| blender_gloom_sight_eye.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
| blender_tree_patch.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
| blender_gloom_gate.webp | Original Blender model Dec 26 2026 | Original work | Hearth/Dimming prop |
