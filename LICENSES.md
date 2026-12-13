# License ledger — Eldmere: The Ninth Oath

| Asset / module | Source | License | Where used |
|---|---|---|---|
| Store icon, feature graphic, lantern-sigil sprite (store-assets/) | Original procedural art by Pip for Walter Scott / Phatass (generate_eldmere_art.py, generate_lantern_sigil.py; Pixelorama v1.2.4, MIT tool) | Original work, free for commercial use in Eldmere | Play listing; launcher mipmaps derived from store icon |
| Noto Serif Display / Noto Sans (rendered into feature graphic) | System fonts | SIL Open Font License 1.1 (no attribution required in image) | store-assets/feature-graphic-1024x500.png |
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

