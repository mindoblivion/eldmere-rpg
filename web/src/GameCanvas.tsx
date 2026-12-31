import React, { useRef, useEffect, useCallback, useState } from "react";
import type { GameState, WorldEntity, PlayerAppearance } from "./engine";
import { activeObjective } from "./storyEngine";
import { findPath, addChat, readWispNote, tutorialObjectiveEntityId, tutorialObjectiveTarget, tutorialObjectiveActTarget } from "./engine";
import { wispsInZone, wispAt, wispKindLabel, wispSignature, wispReadCount, WISP_NOTES, WISP_READ_RADIUS, type WispNote } from "./wisps";
import { DARK_AREAS, LANTERN_SECRETS, CARRIED_RADIUS, PLACED_RADIUS, darkAreaAt, isTileLit, lightLevelAt } from "./lantern";
import { GLOOM_SECRETS } from "./sideways";
import { selectBossBarTarget } from "./kindled";
import { SHRINE_RADIUS, isShrineLit, shrineInZone, shrineLightSource } from "./shrines";
import { DEPLETION_RESPAWN_TICKS } from "./tick";
import { getItem } from "./data/items";
import { SKILLS } from "./data/gameConfig";
import { NEW_SKILLS } from "./characterStats";
import type { ZoneTileType, ZoneDefinition } from "./types";
import { lootBeamFor, drawLootBeam } from "./lootBeam";
import { lanternState, propLanternView } from "./lanternWorld";
import { shouldDrawFrame, dprForQuality, adaptiveRenderScale } from "./mobile";
import {
  atmosphereFor, drawAtmosphere, drawSkyBackground, drawVignette,
  drawSoftShadow, drawPropGrounding, drawGlowPool, glowPulse,
  drawEdgeShade, drawWaterSparkle, shadeVariation,
  drawLanternLight, drawRevealSparkle, lanternRevealProgress,
  drawWispNote, drawSidewaysTransition, sidewaysTransitionProgress,
  telegraphCue, drawTelegraphPattern,
  darkenColour, lightenColour, groundCachePlan, staticTileLists,
  type StaticTile,
} from "./canvasFx";
import type { GameSettings } from "./settings";
import { crestKindForEmoji, originForClass, headKindForItem, type CrestKind } from "./components/HeroFigure";
import barrelUrl from "./assets/props/barrel.webp";
import crateWoodenUrl from "./assets/props/crate_wooden.webp";
import chestWoodUrl from "./assets/props/chest_wood.webp";
import stallEmptyUrl from "./assets/props/stall_empty.webp";
import anvilUrl from "./assets/props/anvil.webp";
import weaponStandUrl from "./assets/props/weapon_stand.webp";
import workbenchUrl from "./assets/props/workbench.webp";
import benchUrl from "./assets/props/bench.webp";
import tableLargeUrl from "./assets/props/table_large.webp";
import bookcaseUrl from "./assets/props/bookcase.webp";
import cauldronUrl from "./assets/props/cauldron.webp";
import dummyUrl from "./assets/props/dummy.webp";
import coinPileUrl from "./assets/props/coin_pile.webp";
import potionUrl from "./assets/props/potion.webp";
// Rendered with Blender (art/blender/render_prop.py). Anchors are measured
// from the rendered alpha, not hand-placed.
import streetLampUrl from "./assets/props/street_lamp.webp";
import wellStoneUrl from "./assets/props/well_stone.webp";
import handCartUrl from "./assets/props/hand_cart.webp";
import signpostUrl from "./assets/props/signpost.webp";
import campfireUrl from "./assets/props/campfire.webp";
// Mesh-wave props (Dec 11, original Blender models by Pip; see LICENSES.md).
// Iso sprites re-rendered from the preserved GLBs at this file's camera
// convention (art/blender/render_prop.py) so nothing is clipped; anchors
// measured from rendered alpha. drawWidthTiles is scaled down from true
// model size (shrine 1.71, stall 1.88, well 1.47 tiles) to fit one-tile
// footprints alongside the existing props.
import lanternShrineUrl from "./assets/props/lantern_shrine.webp";
import marketStallUrl from "./assets/props/market_stall.webp";
import oathStoneUrl from "./assets/props/oath_stone.webp";
import villageWellUrl from "./assets/props/village_well.webp";
import clueCasketUrl from "./assets/props/clue_casket.webp";
import lanternSignpostUrl from "./assets/props/lantern_signpost.webp";
// Kenney CC0 prop sprites (Dec 13, Graveyard/Nature kits — see LICENSES.md).
// Iso renders from the pack GLBs at this file's camera convention, scaled
// per prop before rendering; anchors measured from rendered alpha.
import kenneyGravestoneRoundUrl from "./assets/props/kenney_gravestone_round.webp";
import kenneyGravestoneCrossUrl from "./assets/props/kenney_gravestone_cross.webp";
import kenneyCoffinUrl from "./assets/props/kenney_coffin.webp";
import kenneyCandlesUrl from "./assets/props/kenney_candles.webp";
import kenneyPineCrookedUrl from "./assets/props/kenney_pine_crooked.webp";
import kenneyHayBaleUrl from "./assets/props/kenney_hay_bale.webp";
import kenneyCryptSmallUrl from "./assets/props/kenney_crypt_small.webp";
import kenneyMushroomsUrl from "./assets/props/kenney_mushrooms.webp";
import kenneyOakUrl from "./assets/props/kenney_oak.webp";
// CC0-pack prop sprites (Dec 13, Quaternius Medieval Village + Stylized
// Nature MegaKits and KayKit Dungeon Remastered — see LICENSES.md).
// Iso renders at this file's camera convention, scaled per prop before
// rendering; anchors measured from rendered alpha + footprint centre.
import cc0WagonUrl from "./assets/props/cc0_wagon.webp";
import cc0WoodenFenceUrl from "./assets/props/cc0_wooden_fence.webp";
import cc0BushFlowersUrl from "./assets/props/cc0_bush_flowers.webp";
import cc0FlowersUrl from "./assets/props/cc0_flowers.webp";
import cc0RockUrl from "./assets/props/cc0_rock.webp";
import cc0DeadTreeUrl from "./assets/props/cc0_dead_tree.webp";
import cc0BedUrl from "./assets/props/cc0_bed.webp";
import cc0TorchUrl from "./assets/props/cc0_torch.webp";
// Blender-refine prop sprites (Dec 13, original Blender models — see
// LICENSES.md). Iso renders at this file's camera convention; anchors
// measured from rendered alpha.
import blenderTrophyCupUrl from "./assets/props/blender_trophy_cup.webp";
import blenderBannerStandUrl from "./assets/props/blender_banner_stand.webp";
import blenderAmphoraClusterUrl from "./assets/props/blender_amphora_cluster.webp";
import blenderScarecrowUrl from "./assets/props/blender_scarecrow.webp";
import blenderMushroomClusterUrl from "./assets/props/blender_mushroom_cluster.webp";
import blenderCrystalClusterUrl from "./assets/props/blender_crystal_cluster.webp";
import blenderBeehiveUrl from "./assets/props/blender_beehive.webp";
import blenderFishingRackUrl from "./assets/props/blender_fishing_rack.webp";
import blenderLanternKeeperUrl from "./assets/props/blender_lantern_keeper.webp";
import blenderRuneGateUrl from "./assets/props/blender_rune_gate.webp";
import blenderAlembicStillUrl from "./assets/props/blender_alembic_still.webp";
import blenderRowboatUrl from "./assets/props/blender_rowboat.webp";
// Blender arena wave (Dec 25 2026, original procedural models — see
// LICENSES.md). Boss-arena set pieces rendered at this file's camera
// convention; anchors measured from rendered alpha.
import blenderArenaPillarUrl from "./assets/props/blender_arena_pillar.webp";
import blenderBrazierUrl from "./assets/props/blender_brazier.webp";
import blenderThroneUrl from "./assets/props/blender_throne.webp";
import blenderDarkAltarUrl from "./assets/props/blender_dark_altar.webp";
import blenderPortalRingUrl from "./assets/props/blender_portal_ring.webp";
// Blender boss/placeholder wave Dec 26 2026 original models
import blender_boss_ursalorUrl from "./assets/props/blender_boss_ursalor.webp";
import blender_boss_venomaraUrl from "./assets/props/blender_boss_venomara.webp";
import blender_boss_tektonUrl from "./assets/props/blender_boss_tekton.webp";
import blender_boss_mutadileUrl from "./assets/props/blender_boss_mutadile.webp";
import blender_boss_ulmUrl from "./assets/props/blender_boss_ulm.webp";
import blender_boss_verzaUrl from "./assets/props/blender_boss_verza.webp";
import blender_boss_graardorUrl from "./assets/props/blender_boss_graardor.webp";
import blender_boss_zilyanaUrl from "./assets/props/blender_boss_zilyana.webp";
import blender_bloodfiendUrl from "./assets/props/blender_bloodfiend.webp";
import blender_fountainUrl from "./assets/props/blender_fountain.webp";
import blender_herb_patchUrl from "./assets/props/blender_herb_patch.webp";
import blender_egg_nestUrl from "./assets/props/blender_egg_nest.webp";
import blenderPortalSwirlUrl from "./assets/props/blender_portal_swirl.webp";
import blenderRewardChestUrl from "./assets/props/blender_reward_chest.webp";
import blenderAgilityCourseUrl from "./assets/props/blender_agility_course.webp";
import blenderCaveEntranceUrl from "./assets/props/blender_cave_entrance.webp";
import blenderFerryShipUrl from "./assets/props/blender_ferry_ship.webp";
import blenderGemStallUrl from "./assets/props/blender_gem_stall.webp";
import blenderMuseumPedestalUrl from "./assets/props/blender_museum_pedestal.webp";
import blenderDeedBoardUrl from "./assets/props/blender_deed_board.webp";
import blenderDimmingShrineUrl from "./assets/props/blender_dimming_lantern_shrine.webp";
import blenderGloomSightEyeUrl from "./assets/props/blender_gloom_sight_eye.webp";
import blenderTreePatchUrl from "./assets/props/blender_tree_patch.webp";
import blenderGloomGateUrl from "./assets/props/blender_gloom_gate.webp";





// CC0 prop sprites (Quaternius Fantasy Props MegaKit, CC0 1.0 — see LICENSES.md).
// Pre-rendered isometric; anchor = footprint centre at ground level (fraction of
// sprite), drawWidthTiles restores true relative size (1 model unit = 1 tile).
// `glow` (in tiles) adds a warm pool of light on the ground: lit lamps and fires.
interface PropDef { url: string; anchorX: number; anchorY: number; drawWidthTiles: number; glow?: number; }
const PROP_DEFS: Record<string, PropDef> = {
  barrel: { url: barrelUrl, anchorX: 0.4993, anchorY: 0.8876, drawWidthTiles: 0.497 },
  crate_wooden: { url: crateWoodenUrl, anchorX: 0.4982, anchorY: 0.8248, drawWidthTiles: 0.825 },
  chest_wood: { url: chestWoodUrl, anchorX: 0.5, anchorY: 0.7319, drawWidthTiles: 0.978 },
  stall_empty: { url: stallEmptyUrl, anchorX: 0.4966, anchorY: 0.8547, drawWidthTiles: 1.357 },
  anvil: { url: anvilUrl, anchorX: 0.5425, anchorY: 0.8495, drawWidthTiles: 0.601 },
  weapon_stand: { url: weaponStandUrl, anchorX: 0.5023, anchorY: 0.7669, drawWidthTiles: 1.17 },
  workbench: { url: workbenchUrl, anchorX: 0.5, anchorY: 0.7612, drawWidthTiles: 1.527 },
  bench: { url: benchUrl, anchorX: 0.5, anchorY: 0.7198, drawWidthTiles: 1.661 },
  table_large: { url: tableLargeUrl, anchorX: 0.5, anchorY: 0.7, drawWidthTiles: 1.97 },
  bookcase: { url: bookcaseUrl, anchorX: 0.5008, anchorY: 0.8945, drawWidthTiles: 0.946 },
  cauldron: { url: cauldronUrl, anchorX: 0.5018, anchorY: 0.8742, drawWidthTiles: 0.671 },
  dummy: { url: dummyUrl, anchorX: 0.4953, anchorY: 0.9382, drawWidthTiles: 0.487 },
  coin_pile: { url: coinPileUrl, anchorX: 0.5092, anchorY: 0.6873, drawWidthTiles: 0.639 },
  potion: { url: potionUrl, anchorX: 0.501, anchorY: 0.9255, drawWidthTiles: 0.324 },
  street_lamp: { url: streetLampUrl, anchorX: 0.5, anchorY: 0.9287, drawWidthTiles: 0.614, glow: 1.05 },
  well_stone: { url: wellStoneUrl, anchorX: 0.5, anchorY: 0.9033, drawWidthTiles: 1.091 },
  hand_cart: { url: handCartUrl, anchorX: 0.5, anchorY: 0.8291, drawWidthTiles: 1.474 },
  signpost: { url: signpostUrl, anchorX: 0.5, anchorY: 0.9189, drawWidthTiles: 1.117 },
  campfire: { url: campfireUrl, anchorX: 0.5, anchorY: 0.7939, drawWidthTiles: 1.009, glow: 0.75 },
  lantern_shrine: { url: lanternShrineUrl, anchorX: 0.5, anchorY: 0.875, drawWidthTiles: 1.45, glow: 1.15 },
  market_stall: { url: marketStallUrl, anchorX: 0.5, anchorY: 0.9414, drawWidthTiles: 1.55 },
  oath_stone: { url: oathStoneUrl, anchorX: 0.5, anchorY: 0.9375, drawWidthTiles: 1.05, glow: 0.55 },
  village_well: { url: villageWellUrl, anchorX: 0.5, anchorY: 0.9082, drawWidthTiles: 1.2 },
  clue_casket: { url: clueCasketUrl, anchorX: 0.501, anchorY: 0.9297, drawWidthTiles: 0.95 },
  lantern_signpost: { url: lanternSignpostUrl, anchorX: 0.5, anchorY: 0.9355, drawWidthTiles: 1.0, glow: 0.7 },
  kenney_gravestone_round: { url: kenneyGravestoneRoundUrl, anchorX: 0.5, anchorY: 0.9307, drawWidthTiles: 0.778 },
  kenney_gravestone_cross: { url: kenneyGravestoneCrossUrl, anchorX: 0.5, anchorY: 0.9385, drawWidthTiles: 0.68 },
  kenney_coffin: { url: kenneyCoffinUrl, anchorX: 0.502, anchorY: 0.833, drawWidthTiles: 1.139 },
  kenney_candles: { url: kenneyCandlesUrl, anchorX: 0.542, anchorY: 0.915, drawWidthTiles: 0.514, glow: 0.7 },
  kenney_pine_crooked: { url: kenneyPineCrookedUrl, anchorX: 0.5, anchorY: 0.8369, drawWidthTiles: 1.358 },
  kenney_hay_bale: { url: kenneyHayBaleUrl, anchorX: 0.5, anchorY: 0.915, drawWidthTiles: 1.145 },
  kenney_crypt_small: { url: kenneyCryptSmallUrl, anchorX: 0.5, anchorY: 0.9463, drawWidthTiles: 2.163 },
  kenney_mushrooms: { url: kenneyMushroomsUrl, anchorX: 0.457, anchorY: 0.876, drawWidthTiles: 0.498 },
  kenney_oak: { url: kenneyOakUrl, anchorX: 0.5, anchorY: 0.8643, drawWidthTiles: 0.933 },
  cc0_wagon: { url: cc0WagonUrl, anchorX: 0.5, anchorY: 0.6756, drawWidthTiles: 1.828 },
  cc0_wooden_fence: { url: cc0WoodenFenceUrl, anchorX: 0.5023, anchorY: 0.6983, drawWidthTiles: 0.847 },
  cc0_bush_flowers: { url: cc0BushFlowersUrl, anchorX: 0.4682, anchorY: 0.9031, drawWidthTiles: 0.859 },
  cc0_flowers: { url: cc0FlowersUrl, anchorX: 0.3961, anchorY: 0.9393, drawWidthTiles: 0.518 },
  cc0_rock: { url: cc0RockUrl, anchorX: 0.4886, anchorY: 0.7358, drawWidthTiles: 1.137 },
  cc0_dead_tree: { url: cc0DeadTreeUrl, anchorX: 0.4629, anchorY: 0.9762, drawWidthTiles: 1.679 },
  cc0_bed: { url: cc0BedUrl, anchorX: 0.5143, anchorY: 0.6142, drawWidthTiles: 1.629 },
  cc0_torch: { url: cc0TorchUrl, anchorX: 0.5032, anchorY: 0.9842, drawWidthTiles: 0.456, glow: 0.8 },
  blender_trophy_cup: { url: blenderTrophyCupUrl, anchorX: 0.5, anchorY: 0.9561, drawWidthTiles: 0.705 },
  blender_banner_stand: { url: blenderBannerStandUrl, anchorX: 0.5, anchorY: 0.9346, drawWidthTiles: 0.671 },
  blender_amphora_cluster: { url: blenderAmphoraClusterUrl, anchorX: 0.4834, anchorY: 0.8506, drawWidthTiles: 0.687 },
  blender_scarecrow: { url: blenderScarecrowUrl, anchorX: 0.501, anchorY: 0.9502, drawWidthTiles: 0.978 },
  // Blender wave2 (Dec 18 2026): mushroom/crystal/beehive/fishing-rack
  // sprites, anchors measured from rendered alpha like the Dec 13 set.
  blender_mushroom_cluster: { url: blenderMushroomClusterUrl, anchorX: 0.5, anchorY: 0.9463, drawWidthTiles: 0.918 },
  blender_crystal_cluster: { url: blenderCrystalClusterUrl, anchorX: 0.5039, anchorY: 0.8818, drawWidthTiles: 0.896 },
  blender_beehive: { url: blenderBeehiveUrl, anchorX: 0.501, anchorY: 0.9541, drawWidthTiles: 0.905 },
  blender_fishing_rack: { url: blenderFishingRackUrl, anchorX: 0.5205, anchorY: 0.9209, drawWidthTiles: 0.903 },
  // Blender wave3 (Dec 19 2026): lantern-keeper NPC character, rune
  // gate, alembic still, rowboat; textured models, anchors measured
  // from rendered alpha like the earlier sets.
  blender_lantern_keeper: { url: blenderLanternKeeperUrl, anchorX: 0.459, anchorY: 0.9385, drawWidthTiles: 0.771, glow: 0.85 },
  blender_rune_gate: { url: blenderRuneGateUrl, anchorX: 0.498, anchorY: 0.9443, drawWidthTiles: 0.906, glow: 0.5 },
  blender_alembic_still: { url: blenderAlembicStillUrl, anchorX: 0.5059, anchorY: 0.9365, drawWidthTiles: 0.95, glow: 0.6 },
  blender_rowboat: { url: blenderRowboatUrl, anchorX: 0.5361, anchorY: 0.8389, drawWidthTiles: 1.05, glow: 0.55 },
  // Arena wave anchors measured from rendered alpha (384px Cycles render,
  // shipped 320px WebP q82). Braziers/portals glow like the other lit props.
  blender_arena_pillar: { url: blenderArenaPillarUrl, anchorX: 0.4987, anchorY: 0.9544, drawWidthTiles: 0.679 },
  blender_brazier: { url: blenderBrazierUrl, anchorX: 0.5, anchorY: 0.9336, drawWidthTiles: 0.878, glow: 0.9 },
  blender_throne: { url: blenderThroneUrl, anchorX: 0.5, anchorY: 0.9544, drawWidthTiles: 1.224 },
  blender_dark_altar: { url: blenderDarkAltarUrl, anchorX: 0.4883, anchorY: 0.9518, drawWidthTiles: 0.825, glow: 0.55 },
  blender_portal_ring: { url: blenderPortalRingUrl, anchorX: 0.5, anchorY: 0.9492, drawWidthTiles: 1.13, glow: 0.8 },
  blender_boss_ursalor: { url: blender_boss_ursalorUrl, anchorX: 0.4594, anchorY: 0.9453, drawWidthTiles: 1.4 },
  blender_boss_venomara: { url: blender_boss_venomaraUrl, anchorX: 0.5, anchorY: 0.9359, drawWidthTiles: 1.9, glow: 0.5 },
  blender_boss_tekton: { url: blender_boss_tektonUrl, anchorX: 0.4641, anchorY: 0.9516, drawWidthTiles: 1.6, glow: 0.6 },
  blender_boss_mutadile: { url: blender_boss_mutadileUrl, anchorX: 0.4938, anchorY: 0.8859, drawWidthTiles: 2.2 },
  blender_boss_ulm: { url: blender_boss_ulmUrl, anchorX: 0.4547, anchorY: 0.8828, drawWidthTiles: 1.8, glow: 0.7 },
  blender_boss_verza: { url: blender_boss_verzaUrl, anchorX: 0.5016, anchorY: 0.9172, drawWidthTiles: 1.5, glow: 0.5 },
  blender_boss_graardor: { url: blender_boss_graardorUrl, anchorX: 0.4984, anchorY: 0.9578, drawWidthTiles: 1.7 },
  blender_boss_zilyana: { url: blender_boss_zilyanaUrl, anchorX: 0.4578, anchorY: 0.9234, drawWidthTiles: 1.5, glow: 0.6 },
  blender_bloodfiend: { url: blender_bloodfiendUrl, anchorX: 0.4453, anchorY: 0.9234, drawWidthTiles: 1.15 },
  blender_fountain: { url: blender_fountainUrl, anchorX: 0.5, anchorY: 0.8891, drawWidthTiles: 1.7, glow: 0.4 },
  blender_herb_patch: { url: blender_herb_patchUrl, anchorX: 0.5, anchorY: 0.8859, drawWidthTiles: 1.35 },
  blender_egg_nest: { url: blender_egg_nestUrl, anchorX: 0.5, anchorY: 0.8203, drawWidthTiles: 1.1 },
  blender_portal_swirl: { url: blenderPortalSwirlUrl, anchorX: 0.5094, anchorY: 0.9516, drawWidthTiles: 1.15, glow: 0.8 },
  blender_reward_chest: { url: blenderRewardChestUrl, anchorX: 0.4891, anchorY: 0.9391, drawWidthTiles: 1.1, glow: 0.5 },
  blender_agility_course: { url: blenderAgilityCourseUrl, anchorX: 0.475, anchorY: 0.8922, drawWidthTiles: 1.2 },
  blender_cave_entrance: { url: blenderCaveEntranceUrl, anchorX: 0.4875, anchorY: 0.8234, drawWidthTiles: 1.3 },
  blender_ferry_ship: { url: blenderFerryShipUrl, anchorX: 0.5, anchorY: 0.9047, drawWidthTiles: 1.6 },
  blender_gem_stall: { url: blenderGemStallUrl, anchorX: 0.5, anchorY: 0.9547, drawWidthTiles: 1.25 },
  blender_museum_pedestal: { url: blenderMuseumPedestalUrl, anchorX: 0.4977, anchorY: 0.9812, drawWidthTiles: 1.05 },
  blender_deed_board: { url: blenderDeedBoardUrl, anchorX: 0.4973, anchorY: 0.9812, drawWidthTiles: 1.35, glow: 0.55 },
  blender_dimming_lantern_shrine: { url: blenderDimmingShrineUrl, anchorX: 0.498, anchorY: 0.9812, drawWidthTiles: 1.45 },
  blender_gloom_sight_eye: { url: blenderGloomSightEyeUrl, anchorX: 0.5, anchorY: 0.9844, drawWidthTiles: 1.1, glow: 0.5 },
  blender_tree_patch: { url: blenderTreePatchUrl, anchorX: 0.5, anchorY: 0.9799, drawWidthTiles: 1.45 },
  blender_gloom_gate: { url: blenderGloomGateUrl, anchorX: 0.5021, anchorY: 0.9812, drawWidthTiles: 1.4, glow: 0.45 },
};
const ENTITY_PROP_SPRITES: Record<string,string> = { boss_ursalor:"blender_boss_ursalor",boss_venomara:"blender_boss_venomara",boss_tekton:"blender_boss_tekton",boss_mutadile:"blender_boss_mutadile",boss_ulm:"blender_boss_ulm",boss_verza:"blender_boss_verza",boss_graardor:"blender_boss_graardor",boss_zilyana:"blender_boss_zilyana",bloodfiend:"blender_bloodfiend",fountain:"blender_fountain",farming_herb_patch:"blender_herb_patch",farming_allotment_patch:"blender_herb_patch",egg_nest:"blender_egg_nest" };
Object.assign(ENTITY_PROP_SPRITES, {
  house_portal:"blender_portal_swirl",raid_portal:"blender_portal_swirl",thorns_portal:"blender_portal_swirl",crypts_portal:"blender_portal_swirl",gwd_portal:"blender_portal_swirl",emberkin_portal:"blender_portal_swirl",slayer_dungeon_portal:"blender_portal_swirl",dragon_exit:"blender_portal_swirl",emberkin_exit:"blender_portal_swirl",house_exit_portal:"blender_portal_swirl",poh_teleport_portal:"blender_portal_swirl",deep_exit:"blender_portal_swirl",tob_exit:"blender_portal_swirl",gwd_exit:"blender_portal_swirl",
  grimjaw_cave_entrance:"blender_cave_entrance",crypt_entrance:"blender_cave_entrance",cave_exit:"blender_cave_entrance",crypt_exit:"blender_cave_entrance",slayer_exit:"blender_cave_entrance",crypts_exit:"blender_cave_entrance",
  deep_reward_chest:"blender_reward_chest",guild_bank_chest:"blender_reward_chest",crypt_chest:"blender_reward_chest",tob_chest:"blender_reward_chest",
  agility_start_wall:"blender_agility_course",agility_tightrope:"blender_agility_course",agility_vault:"blender_agility_course",agility_flagpole:"blender_agility_course",
  cindervale_ferry:"blender_ferry_ship",cindervale_return_ship:"blender_ferry_ship",dock_landmark:"blender_ferry_ship",
  gem_stall:"blender_gem_stall",anvil:"anvil",guild_banner:"blender_banner_stand",poh_dummy:"dummy",
  crypt_altar:"blender_dark_altar",poh_altar:"blender_dark_altar",guild_exit:"blender_rune_gate",
  emberwilds_boundary:"lantern_signpost",emberwilds_return_boundary:"lantern_signpost",
  farming_tree_patch:"blender_tree_patch",compost_bin:"barrel",flour_bin:"crate_wooden",poh_menagerie_bed:"cc0_bed",
});

const propImages = new Map<string, HTMLImageElement>();
function propImage(id: string): HTMLImageElement | null {
  const def = PROP_DEFS[id];
  if (!def) return null;
  let img = propImages.get(id);
  if (!img) {
    img = new Image();
    img.src = def.url;
    propImages.set(id, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const BASE_TILE_W = 96;
const BASE_TILE_H = 48;
const BASE_WALL_H = 42;
const BASE_FENCE_H = 22;

const TILE_COLORS: Record<ZoneTileType, string> = {
  GRASS: "#3a5a2a",
  PATH_COBBLE: "#8a8a7a",
  DIRT: "#6b5337",
  SAND: "#d4c08a",
  WATER: "#2a4a7a",
  BRIDGE: "#8a6a4a",
  FLOOR_WOOD: "#9a7a5a",
  FLOOR_STONE: "#aaa",
  WALL_STONE: "#555",
  WALL_WOOD: "#6a4a2a",
  FENCE: "#8a6a4a",
  JUNGLE: "#2a4a1a",
  OCEAN_WATER: "#1a3a6a",
  BEACH_SAND: "#e4d4a0",
  LAVA: "#cc4400",
  SWAMP_MUCK: "#4a4a2a",
  MARBLE_STONE: "#ddd",
  AUTUMN_DIRT: "#8a6a3a",
  SNOW: "#eef",
};

const ELEVATED_TILES = new Set<string>(["WALL_STONE", "WALL_WOOD", "FENCE"]);
const WATER_TILES = new Set<string>(["WATER", "OCEAN_WATER"]);

// Delegates to canvasFx: the old hex-only parser produced
// "rgb(NaN,NaN,NaN)" for 3-digit hex TILE_COLORS ("#aaa", "#555", ...)
// and for the rgb() strings tilePalette darkens a second time. Canvas
// silently ignores an invalid fillStyle, so those tiles painted with the
// previous tile's colour instead of their own shade.
function darken(colour: string, amt: number): string {
  return darkenColour(colour, amt);
}

function lighten(colour: string, amt: number): string {
  return lightenColour(colour, amt);
}

// Stable pseudo-random 0..1 for a tile, so small details never flicker.
function tileNoise(tx: number, ty: number, salt = 0): number {
  const n = Math.sin(tx * 127.1 + ty * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function getRelativeCombatLevelColor(target: number, player: number): string {
  const d = target - player;
  if (d >= 10) return "#FF3333";
  if (d >= 4) return "#FF6600";
  if (d >= 1) return "#FFAA00";
  if (d === 0) return "#FFEE33";
  if (d >= -3) return "#B4FF33";
  if (d >= -9) return "#66FF44";
  return "#00FF44";
}

function drawDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, fill: string) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawDiamondStroke(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, stroke: string, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

// Feathered three-layer shadow, offset south-east (sun from the
// north-west, matching wall bevels and tree shading). See canvasFx.ts.
function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  drawSoftShadow(ctx, cx, cy, rx, ry);
}

// Trees were emoji. Real trees: a trunk with a shaded side, layered canopies
// and a slow sway, tinted by species.
const TREE_STYLES: Record<string, { leaf: string; light: string; dark: string; trunk: string; shape: "round" | "broad" | "weep" | "conifer" }> = {
  tree: { leaf: "#3f7a34", light: "#63a349", dark: "#284e22", trunk: "#5a4028", shape: "round" },
  oak_tree: { leaf: "#33682a", light: "#53913d", dark: "#1f421a", trunk: "#4b3520", shape: "broad" },
  willow_tree: { leaf: "#6a9b4a", light: "#93c163", dark: "#476f30", trunk: "#5f4a2c", shape: "weep" },
  yew_tree: { leaf: "#22492a", light: "#356438", dark: "#132d17", trunk: "#3d2c1a", shape: "conifer" },
};

// Ore colours for the rock drawings.
const ORE_TINTS: Record<string, string> = {
  copper_rock: "#c87137", tin_rock: "#9aa0a6", iron_rock: "#8a5a4a", clay_rock: "#b48a6a",
  coal_rock: "#2b2b2b", gold_rock: "#e0b528", mithril_rock: "#4f7fbf", adamant_rock: "#3f8f6a",
  runite_rock: "#5fd0c8", essence_rock: "#b9b2e6", gem_rock: "#8e44ad",
};

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Draws a tree or a rock in place of the emoji. Returns false when not one. */
function drawNature(
  ctx: CanvasRenderingContext2D, type: string, cx: number, cy: number,
  TILE_W: number, TILE_H: number, zoom: number, nowMs: number, depleted: boolean,
): boolean {
  const st = TREE_STYLES[type];
  if (st) {
    if (depleted) {
      // A cut tree leaves a stump with a pale sawn top.
      const w = 8 * zoom, h = 10 * zoom;
      ctx.fillStyle = st.trunk;
      ctx.fillRect(cx - w / 2, cy - h, w, h);
      ellipse(ctx, cx, cy - h, w / 2, 2.8 * zoom, "#c2a878");
      return true;
    }
    const wob = MOTION_REDUCED ? 0 : Math.sin(nowMs / 900 + cx * 0.05) * 1.2 * zoom;
    const trunkH = (st.shape === "conifer" ? 20 : 24) * zoom;
    // Trunk, with a shaded right side.
    ctx.fillStyle = st.trunk;
    ctx.beginPath();
    ctx.moveTo(cx - 4.5 * zoom, cy);
    ctx.lineTo(cx - 2.6 * zoom + wob, cy - trunkH);
    ctx.lineTo(cx + 2.6 * zoom + wob, cy - trunkH);
    ctx.lineTo(cx + 4.5 * zoom, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.moveTo(cx + 1 * zoom, cy);
    ctx.lineTo(cx + 2.6 * zoom + wob, cy - trunkH);
    ctx.lineTo(cx + 4.5 * zoom, cy);
    ctx.closePath();
    ctx.fill();

    const topY = cy - trunkH;
    if (st.shape === "conifer") {
      for (let i = 0; i < 3; i++) {
        const w = (36 - i * 9) * zoom;
        const y = topY - i * 14 * zoom;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + wob * (i * 0.4), y);
        ctx.lineTo(cx + w / 2 + wob * (i * 0.4), y);
        ctx.lineTo(cx + wob * (i * 0.4 + 0.3), y - 24 * zoom);
        ctx.closePath();
        ctx.fillStyle = i === 2 ? st.light : st.leaf;
        ctx.fill();
        ctx.strokeStyle = st.dark;
        ctx.lineWidth = Math.max(1, zoom);
        ctx.stroke();
      }
      return true;
    }
    const rx = (st.shape === "broad" ? 32 : st.shape === "weep" ? 29 : 26) * zoom;
    const ry = (st.shape === "broad" ? 17 : 16) * zoom;
    const cyC = topY - ry * 0.55;
    // Dark under-layer, then two lobes, then a sunlit crown: real volume.
    ellipse(ctx, cx + wob, cyC + 4 * zoom, rx, ry, st.dark);
    ellipse(ctx, cx + wob * 0.8 - rx * 0.18, cyC, rx * 0.8, ry * 0.92, st.leaf);
    ellipse(ctx, cx + wob * 0.8 + rx * 0.26, cyC + 1 * zoom, rx * 0.66, ry * 0.8, st.leaf);
    ellipse(ctx, cx + wob - rx * 0.3, cyC - ry * 0.4, rx * 0.6, ry * 0.55, st.light);
    ellipse(ctx, cx + wob + rx * 0.18, cyC - ry * 0.52, rx * 0.38, ry * 0.34, st.light);
    // Leaf clusters on the sunlit side.
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, cx + wob - rx * 0.5 + i * rx * 0.34, cyC - ry * 0.5 + (i % 2) * ry * 0.3, rx * 0.16, ry * 0.18, st.light);
    }
    if (st.shape === "weep") {
      // Hanging strands.
      ctx.strokeStyle = st.leaf;
      ctx.lineWidth = Math.max(1, 1.4 * zoom);
      for (let i = -2; i <= 2; i++) {
        const x = cx + wob + i * rx * 0.42;
        ctx.beginPath();
        ctx.moveTo(x, cyC);
        ctx.quadraticCurveTo(x + 2 * zoom, cyC + ry * 1.3, x - 1 * zoom, cyC + ry * 2.1);
        ctx.stroke();
      }
    }
    return true;
  }

  if (!/_rock$/.test(type) || /patch/.test(type)) return false;
  const ore = ORE_TINTS[type] ?? "#8e8e8e";
  if (depleted) {
    // A mined-out rock leaves a low grey base.
    ellipse(ctx, cx, cy - 3 * zoom, TILE_W * 0.24, TILE_H * 0.2, "#5c5c58");
    return true;
  }
  const w = TILE_W * 0.38, h = TILE_H * 0.62;
  // Two faces and a top, so the rock looks solid.
  ctx.beginPath();
  ctx.moveTo(cx - w, cy);
  ctx.lineTo(cx - w * 0.5, cy - h);
  ctx.lineTo(cx, cy - h * 1.2);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fillStyle = "#8a8a83";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - h * 1.2);
  ctx.lineTo(cx + w * 0.5, cy - h);
  ctx.lineTo(cx + w, cy);
  ctx.closePath();
  ctx.fillStyle = "#5f5f5a";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, cy - h);
  ctx.lineTo(cx, cy - h * 1.2);
  ctx.lineTo(cx + w * 0.5, cy - h);
  ctx.closePath();
  ctx.fillStyle = "#a5a59d";
  ctx.fill();
  // Ore flecks.
  for (let i = 0; i < 5; i++) {
    const fx = cx - w * 0.6 + (i % 3) * w * 0.55;
    const fy = cy - h * (0.25 + (i % 2) * 0.45);
    ctx.fillStyle = ore;
    ctx.fillRect(fx, fy, 4.6 * zoom, 3.2 * zoom);
  }
  return true;
}

// Warm daylight is only painted for open-air zones.
// People were emoji too. These simple drawn figures use the same outline and
// shading ideas as the trees, rocks and buildings, so the scene has one style.
interface HumanoidPalette {
  robe: string;
  trim: string;
  skin: string;
  hair: string;
  /** 0 hair, 1 hood, 2 helmet, 3 hat, 4 chef hat, 5 tricorn. */
  head: 0 | 1 | 2 | 3 | 4 | 5;
  /** 0 none, 1 apron, 2 buttons, 3 shoulder pads. */
  detail?: 0 | 1 | 2 | 3;
  ghost?: boolean;
  small?: boolean;
}

const NPC_PALETTES: Record<string, HumanoidPalette> = {
  npc_guide: { robe: "#6b4c9a", trim: "#e0c56a", skin: "#e8b98f", hair: "#2e2118", head: 1 },
  npc_combat_tutor: { robe: "#5d6773", trim: "#b23b3b", skin: "#dfae86", hair: "#3a2a1c", head: 2, detail: 3 },
  npc_mining_tutor: { robe: "#7a5230", trim: "#c9a227", skin: "#d9a273", hair: "#4a3220", head: 0 },
  npc_fishing_tutor: { robe: "#2f6f73", trim: "#d6d0bd", skin: "#e3b58f", hair: "#3a2a1c", head: 3 },
  npc_banker: { robe: "#2b3a55", trim: "#d4b04a", skin: "#e3b58f", hair: "#2b2b2b", head: 0, detail: 2 },
  npc_ge_clerk: { robe: "#23463a", trim: "#d4b04a", skin: "#d9a273", hair: "#3a2a1c", head: 0, detail: 2 },
  npc_captain_bram: { robe: "#1f2f4a", trim: "#d9b84e", skin: "#e0ad83", hair: "#5a4630", head: 5, detail: 2 },
  npc_guild_clerk: { robe: "#3f3a6b", trim: "#cfc08a", skin: "#e3b58f", hair: "#4a3a2a", head: 0, detail: 2 },
  npc_seed_master: { robe: "#5d6b3a", trim: "#c9a227", skin: "#d9a273", hair: "#4a3220", head: 3 },
  npc_cook: { robe: "#8a6a4a", trim: "#f2ede2", skin: "#e3b58f", hair: "#3a2a1c", head: 4, detail: 1 },
  npc_leprechaun: { robe: "#2f6b36", trim: "#d4b04a", skin: "#e6c39b", hair: "#a8502a", head: 3, small: true },
  npc_slayer_master: { robe: "#3a2b30", trim: "#8e2f36", skin: "#d9a273", hair: "#1d1714", head: 2, detail: 3 },
  npc_grace: { robe: "#4a6f8a", trim: "#d6d0bd", skin: "#e3b58f", hair: "#6a4a2a", head: 0 },
  npc_shopkeeper_general: { robe: "#6b5336", trim: "#e8dcc0", skin: "#e3b58f", hair: "#3a2a1c", head: 3, detail: 1 },
  npc_shopkeeper_weapons: { robe: "#4f5560", trim: "#b23b3b", skin: "#d9a273", hair: "#3a2a1c", head: 0, detail: 3 },
  npc_priest: { robe: "#e8e2d2", trim: "#c9a227", skin: "#e3b58f", hair: "#c9c4b8", head: 1 },
  npc_ghost: { robe: "#cfe3ea", trim: "#8fb6c4", skin: "#eef7fa", hair: "#cfe3ea", head: 0, ghost: true },
  npc_town_guard: { robe: "#2f4a6b", trim: "#9aa4ad", skin: "#dfae86", hair: "#3a2a1c", head: 2, detail: 3 },
  npc_emberkin_master: { robe: "#4a221a", trim: "#ff8a3d", skin: "#c98050", hair: "#2a1512", head: 2, detail: 3 },
  npc_estate_agent: { robe: "#232323", trim: "#e8e2d2", skin: "#e3b58f", hair: "#2b2b2b", head: 0, detail: 2 },
  npc_kolvar: { robe: "#432a63", trim: "#c9a227", skin: "#d9b08f", hair: "#c9c4b8", head: 1 },
};

const VILLAGER_PALETTES: HumanoidPalette[] = [
  { robe: "#7a5b3a", trim: "#d6c8a8", skin: "#e3b58f", hair: "#4a3220", head: 0 },
  { robe: "#5a6b7a", trim: "#cfd6dc", skin: "#d9a273", hair: "#5a4630", head: 0 },
  { robe: "#7a4a52", trim: "#e0cdb8", skin: "#dfae86", hair: "#3a2a1c", head: 0 },
  { robe: "#3f6b5e", trim: "#e8d9a8", skin: "#c98d5f", hair: "#1d1714", head: 0 },
  { robe: "#6b4a7a", trim: "#d8c8e8", skin: "#e8c39b", hair: "#7a3a1c", head: 0 },
];

/** Stable 0..1 hash of an entity seed (villager palette/variant picker). */
function seedHash(seed: number, salt: number): number {
  const n = Math.sin(seed * salt) * 43758.5453;
  return Math.abs(n) % 1;
}

const PLAYER_PALETTES: Record<string, HumanoidPalette> = {
  Warrior: { robe: "#7f8c9b", trim: "#b23b3b", skin: "#e3b58f", hair: "#3a2a1c", head: 2 },
  Knight: { robe: "#6f7f96", trim: "#d4b04a", skin: "#e3b58f", hair: "#3a2a1c", head: 2 },
  Mage: { robe: "#6a4f9e", trim: "#e0c56a", skin: "#e3b58f", hair: "#3a2a1c", head: 1 },
  Wizard: { robe: "#6a4f9e", trim: "#e0c56a", skin: "#e3b58f", hair: "#c9c4b8", head: 1 },
  Rogue: { robe: "#3f4a5a", trim: "#8e5bb5", skin: "#d9a273", hair: "#1d1714", head: 1 },
  Hero: { robe: "#a8382f", trim: "#e0c56a", skin: "#e3b58f", hair: "#4a3220", head: 0 },
  Ranger: { robe: "#4d6b3f", trim: "#c9a227", skin: "#d9a273", hair: "#4a3220", head: 3 },
};

/** Draws a person in place of the emoji. Returns false when the type is not one. */
interface LabelBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Keep name labels readable when two things share a tile: the hero stands on an
 * NPC and both names land on the same pixel row. Each label reports its box; a
 * label that overlaps a placed box by more than half its height climbs one line
 * (three tries at most). Rows near the top edge stop at y = 8.
 */
function placeLabelY(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  placed: LabelBox[],
  lineHeight: number,
  align: CanvasTextAlign = "center",
): number {
  const halfWidth = ctx.measureText(text).width / 2;
  const x1 = align === "left" ? x : x - halfWidth;
  const x2 = align === "left" ? x + halfWidth * 2 : x + halfWidth;
  const halfHeight = lineHeight / 2;
  let ty = y;
  for (let attempt = 0; attempt < 3; attempt++) {
    const clash = placed.some(box => {
      const overlapY = Math.min(box.y2, ty + halfHeight) - Math.max(box.y1, ty - halfHeight);
      const overlapX = Math.min(box.x2, x2) - Math.max(box.x1, x1);
      return overlapX > 0 && overlapY > halfHeight;
    });
    if (!clash) break;
    ty -= lineHeight;
  }
  const minY = 8 + halfHeight;
  if (ty < minY) ty = minY;
  placed.push({ x1, y1: ty - halfHeight, x2, y2: ty + halfHeight });
  return ty;
}

/**
 * The creator crest as a drawn chest emblem (same mapping as HeroFigure's
 * SVG glyphs, simplified for canvas scale). r is the medallion radius.
 */
function drawCrestEmblem(
  ctx: CanvasRenderingContext2D,
  kind: CrestKind,
  x: number, y: number, r: number,
  color: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(20,14,8,0.88)";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.7, r * 0.22);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = r / 10; // glyphs authored in a 20x20 box, like HeroFigure
  const P = (px: number, py: number): [number, number] => [x + px * s, y + py * s];
  if (kind === "mage") {
    ctx.beginPath(); ctx.arc(...P(-1, 0), 7.5 * s, Math.PI * 0.35, Math.PI * 1.65); ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.beginPath(); ctx.arc(...P(5.5, -4), 2 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "knight") {
    ctx.beginPath(); ctx.arc(...P(0, 1), 6.5 * s, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(...P(-6.5, 1), 13 * s, 6 * s);
    ctx.fillStyle = "rgba(20,14,8,0.9)";
    ctx.fillRect(...P(-1.2, -4), 2.4 * s, 11 * s);
  } else if (kind === "rogue") {
    ctx.beginPath(); ctx.moveTo(...P(0, 8)); ctx.lineTo(...P(-2.6, -2)); ctx.lineTo(...P(2.6, -2)); ctx.closePath(); ctx.fill();
    ctx.fillRect(...P(-5.5, -4.6), 11 * s, 2.6 * s);
    ctx.fillRect(...P(-1.4, -9), 2.8 * s, 4.6 * s);
  } else if (kind === "hero") {
    ctx.beginPath();
    ctx.moveTo(...P(-8, 6)); ctx.lineTo(...P(-9, -5)); ctx.lineTo(...P(-3.5, 0));
    ctx.lineTo(...P(0, -8)); ctx.lineTo(...P(3.5, 0)); ctx.lineTo(...P(9, -5)); ctx.lineTo(...P(8, 6));
    ctx.closePath(); ctx.fill();
    ctx.fillRect(...P(-8, 7), 16 * s, 2.6 * s);
  } else if (kind === "ranger") {
    ctx.beginPath(); ctx.moveTo(...P(-7, 8)); ctx.lineTo(...P(6, -5));
    ctx.lineWidth = 2.6 * s; ctx.lineCap = "round"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(...P(1, -9)); ctx.lineTo(...P(8, -8)); ctx.lineTo(...P(7, -1)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(...P(-5, 4), 4.4 * s, 2.6 * s, -0.7, 0, Math.PI * 2); ctx.fill();
  } else {
    // lantern (fallback / legacy crest)
    ctx.fillRect(...P(-5, -5.4), 10 * s, 11 * s);
    ctx.beginPath(); ctx.moveTo(...P(-3, -9)); ctx.lineTo(...P(3, -9)); ctx.lineTo(...P(5, -5.4)); ctx.lineTo(...P(-5, -5.4)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(20,14,8,0.9)";
    ctx.beginPath(); ctx.ellipse(...P(0, 0.4), 2.6 * s, 3.6 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}


/**
 * Role gear for NPCs (Dec 25 2026): a held tool plus a big chest badge, so
 * who someone is reads at phone size from silhouette alone — no emoji.
 * Villagers get one of four seed-picked outfits (basket/hat/shawl/satchel).
 * Drawn after the body/head, before any equipped weapon.
 */
function drawNpcRoleGear(
  ctx: CanvasRenderingContext2D, type: string,
  cx: number, base: number, u: number, armSwing: number,
  seed: number, pal: HumanoidPalette,
): void {
  if (type === "player" || pal.ghost) return;
  const ink = "rgba(0,0,0,0.5)";
  const hxR = cx + 6.1 * u, hyR = base - 10 * u - armSwing; // right hand
  const hxL = cx - 6.1 * u, hyL = base - 10 * u + armSwing; // left hand
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, w: number) => {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(0.8, w * u); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const disc = (x: number, y: number, r: number, fill: string) => {
    ctx.beginPath(); ctx.arc(x, y, r * u, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, 0.7 * u); ctx.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w * u, h * u);
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, 0.7 * u); ctx.strokeRect(x, y, w * u, h * u);
  };
  // Big chest badge with a simple painted icon (shape, not text).
  const badge = (fill: string, icon: string) => {
    const bx = cx + 3.6 * u, by = base - 18.6 * u;
    disc(bx, by, 2.8, fill);
    ctx.strokeStyle = "#fff8e6"; ctx.fillStyle = "#fff8e6";
    ctx.lineWidth = Math.max(0.8, 1.1 * u); ctx.lineCap = "round";
    if (icon === "coin") { ctx.beginPath(); ctx.arc(bx, by, 1.3 * u, 0, Math.PI * 2); ctx.stroke(); }
    else if (icon === "anchor") {
      line(bx, by - 1.7 * u, bx, by + 1.5 * u, "#fff8e6", 1.1);
      line(bx - 1.2 * u, by - 0.7 * u, bx + 1.2 * u, by - 0.7 * u, "#fff8e6", 1.1);
      ctx.beginPath(); ctx.arc(bx, by + 0.4 * u, 1.4 * u, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else if (icon === "sword") {
      line(bx - 1.3 * u, by + 1.4 * u, bx + 1.4 * u, by - 1.5 * u, "#fff8e6", 1.3);
      line(bx - 0.2 * u, by + 1.5 * u, bx - 1.4 * u, by + 0.2 * u, "#fff8e6", 1.0);
    } else if (icon === "flame") {
      ctx.beginPath();
      ctx.moveTo(bx, by - 1.9 * u);
      ctx.quadraticCurveTo(bx + 1.5 * u, by + 0.2 * u, bx + 0.7 * u, by + 1.4 * u);
      ctx.quadraticCurveTo(bx, by + 2.0 * u, bx - 0.7 * u, by + 1.4 * u);
      ctx.quadraticCurveTo(bx - 1.5 * u, by + 0.2 * u, bx, by - 1.9 * u);
      ctx.fill();
    } else if (icon === "fish") {
      ctx.beginPath(); ctx.ellipse(bx - 0.3 * u, by, 1.5 * u, 0.9 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 1.0 * u, by); ctx.lineTo(bx + 2.0 * u, by - 1.0 * u); ctx.lineTo(bx + 2.0 * u, by + 1.0 * u);
      ctx.closePath(); ctx.fill();
    } else if (icon === "book") {
      box(bx - 1.4 * u, by - 1.6 * u, 2.8, 3.2, "#fff8e6");
      line(bx, by - 1.6 * u, bx, by + 1.6 * u, fill, 0.9);
    } else if (icon === "leaf") {
      ctx.beginPath(); ctx.ellipse(bx, by, 1.0 * u, 1.7 * u, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (icon === "sun") {
      disc(bx, by, 1.1, "#fff8e6");
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        line(bx + Math.cos(a) * 1.5 * u, by + Math.sin(a) * 1.5 * u,
             bx + Math.cos(a) * 2.1 * u, by + Math.sin(a) * 2.1 * u, "#fff8e6", 0.9);
      }
    } else if (icon === "skull") {
      disc(bx, by - 0.2 * u, 1.5, "#f2ede2");
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.arc(bx - 0.6 * u, by - 0.3 * u, 0.38 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 0.6 * u, by - 0.3 * u, 0.38 * u, 0, Math.PI * 2); ctx.fill();
    } else if (icon === "key") {
      ctx.beginPath(); ctx.arc(bx - 0.7 * u, by - 0.7 * u, 1.0 * u, 0, Math.PI * 2); ctx.stroke();
      line(bx, by, bx + 1.6 * u, by + 1.6 * u, "#fff8e6", 1.1);
      line(bx + 1.0 * u, by + 1.6 * u, bx + 1.6 * u, by + 1.0 * u, "#fff8e6", 1.0);
    } else if (icon === "crystal") {
      ctx.beginPath();
      ctx.moveTo(bx, by - 2.0 * u); ctx.lineTo(bx + 1.2 * u, by + 0.4 * u);
      ctx.lineTo(bx, by + 1.8 * u); ctx.lineTo(bx - 1.2 * u, by + 0.4 * u);
      ctx.closePath(); ctx.fill();
    } else { disc(bx, by, 1.2, "#fff8e6"); }
  };
  const sword = (big = false) => {
    const len = big ? 15 : 12;
    line(hxR, hyR + 2 * u, hxR + 4.5 * u, hyR - len * u, "#cfd8dc", big ? 2.6 : 2.0);
    line(hxR - 1.6 * u, hyR - 1.2 * u, hxR + 2.2 * u, hyR + 1.4 * u, "#c9a227", 1.6);
  };
  const book = (x: number, y: number, cover: string) => {
    box(x - 3.2 * u, y - 2.6 * u, 6.4, 5.2, cover);
    box(x - 2.7 * u, y - 2.1 * u, 5.4, 4.2, "#f2ede2");
    line(x, y - 2.1 * u, x, y + 2.1 * u, cover, 0.8);
  };
  const apron = (color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 3.6 * u, base - 20 * u); ctx.lineTo(cx + 3.6 * u, base - 20 * u);
    ctx.lineTo(cx + 4.8 * u, base - 7 * u); ctx.lineTo(cx - 4.8 * u, base - 7 * u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, 0.7 * u); ctx.stroke();
  };

  switch (type) {
    case "npc_cook": {
      // Red neckerchief + a ladle held high (chef hat/apron already drawn).
      ctx.fillStyle = "#b23b3b";
      ctx.beginPath();
      ctx.moveTo(cx - 3.4 * u, base - 22.6 * u); ctx.lineTo(cx + 3.4 * u, base - 22.6 * u);
      ctx.lineTo(cx, base - 18.6 * u); ctx.closePath(); ctx.fill();
      line(hxR, hyR + 1 * u, hxR + 5 * u, hyR - 9 * u, "#8a8a83", 1.6);
      ctx.beginPath(); ctx.ellipse(hxR + 6 * u, hyR - 10 * u, 2.6 * u, 1.9 * u, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = "#b9bec4"; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      badge("#b23b3b", "flame");
      break;
    }
    case "npc_banker": case "npc_ge_clerk": {
      book(hxL - 1 * u, hyL - 1 * u, type === "npc_banker" ? "#5a3a22" : "#1f4a3a");
      disc(hxR + 1 * u, hyR - 2 * u, 2.2, "#e0b528"); // held coin
      badge("#c9a227", "coin");
      break;
    }
    case "npc_guild_clerk": {
      // Rolled charter scroll in the left hand.
      box(hxL - 4.6 * u, hyL - 1.6 * u, 7.5, 3.2, "#e8dcc0");
      disc(hxL - 4.6 * u, hyL, 1.6, "#cbb98f");
      badge("#3f3a6b", "book");
      break;
    }
    case "npc_estate_agent": {
      disc(hxR + 1 * u, hyR - 3 * u, 1.8, "#c9a227"); // key ring
      line(hxR + 1 * u, hyR - 1.4 * u, hxR + 1 * u, hyR + 2.6 * u, "#c9a227", 1.4);
      badge("#232323", "key");
      break;
    }
    case "npc_captain_bram": {
      // Gold epaulettes + brass telescope raised to scan the harbour.
      ctx.fillStyle = "#d9b84e";
      ctx.beginPath(); ctx.ellipse(cx - 6.4 * u, base - 21.6 * u, 3.0 * u, 1.6 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6.4 * u, base - 21.6 * u, 3.0 * u, 1.6 * u, 0, 0, Math.PI * 2); ctx.fill();
      line(hxR, hyR, hxR + 7 * u, hyR - 6 * u, "#8a6a2a", 3.0);
      line(hxR + 4.4 * u, hyR - 3.8 * u, hxR + 8.6 * u, hyR - 7.4 * u, "#d9b84e", 2.2);
      badge("#1f2f4a", "anchor");
      break;
    }
    case "npc_combat_tutor": {
      sword();
      box(hxL - 3.4 * u, hyL - 5 * u, 6.2, 8.5, "#7a2e2e"); // practice shield
      disc(hxL - 0.3 * u, hyL - 0.8 * u, 1.5, "#c9a227");
      badge("#b23b3b", "sword");
      break;
    }
    case "npc_mining_tutor": {
      line(hxR, hyR + 3 * u, hxR + 3.4 * u, hyR - 8 * u, "#7a5230", 2.0); // pick handle
      ctx.strokeStyle = "#9aa4ad"; ctx.lineWidth = Math.max(1, 2.2 * u); ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(hxR + 3.4 * u, hyR - 6.4 * u, 5.2 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      badge("#7a5230", "crystal");
      break;
    }
    case "npc_fishing_tutor": {
      line(hxR, hyR + 2 * u, hxR + 10 * u, hyR - 13 * u, "#c9a86a", 2.2); // rod
      line(hxR + 10 * u, hyR - 13 * u, hxR + 10.6 * u, hyR - 5 * u, "rgba(240,240,240,0.85)", 0.7);
      disc(hxR + 10.6 * u, hyR - 4.4 * u, 0.9, "#b23b3b"); // bobber
      badge("#2f6f73", "fish");
      break;
    }
    case "npc_guide": {
      book(cx, base - 12.5 * u, "#8e2f36"); // open guidebook held in front
      badge("#6b4c9a", "book");
      break;
    }
    case "npc_seed_master": {
      // Seed sack in the left hand, sprout badge.
      ctx.beginPath(); ctx.ellipse(hxL - 1 * u, hyL + 2.4 * u, 3.4 * u, 4.0 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#a8895a"; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      line(hxL - 2.4 * u, hyL - 1.2 * u, hxL + 0.4 * u, hyL - 1.2 * u, "#7a5f3a", 1.6);
      badge("#5d6b3a", "leaf");
      break;
    }
    case "npc_slayer_master": sword(true); badge("#3a2b30", "skull"); break;
    case "npc_town_guard": {
      line(hxR + 1 * u, hyR + 9 * u, hxR + 1 * u, hyR - 17 * u, "#7a5230", 1.8); // spear
      ctx.beginPath();
      ctx.moveTo(hxR + 1 * u, hyR - 21 * u); ctx.lineTo(hxR + 2.8 * u, hyR - 16.4 * u);
      ctx.lineTo(hxR - 0.8 * u, hyR - 16.4 * u); ctx.closePath();
      ctx.fillStyle = "#cfd8dc"; ctx.fill();
      box(hxL - 3.2 * u, hyL - 5 * u, 6.0, 8.5, "#2f4a6b");
      badge("#2f4a6b", "sword");
      break;
    }
    case "npc_priest": {
      book(hxL - 1 * u, hyL - 1 * u, "#8a6a2a");
      badge("#c9a227", "sun");
      break;
    }
    case "npc_shopkeeper_general": {
      ctx.beginPath(); ctx.ellipse(hxR + 1 * u, hyR + 2.2 * u, 2.8 * u, 3.2 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#7a5230"; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke(); // coin purse
      badge("#6b5336", "coin");
      break;
    }
    case "npc_shopkeeper_weapons": sword(); badge("#4f5560", "sword"); break;
    case "npc_grace": {
      // Teal scarf streaming behind + feather badge.
      ctx.fillStyle = "#2f8a8a";
      ctx.beginPath();
      ctx.moveTo(cx - 3 * u, base - 22 * u); ctx.lineTo(cx + 3 * u, base - 22 * u);
      ctx.lineTo(cx - 8.5 * u, base - 13 * u); ctx.lineTo(cx - 5 * u, base - 12 * u);
      ctx.closePath(); ctx.fill();
      badge("#2f8a8a", "leaf");
      break;
    }
    case "npc_emberkin_master": {
      line(hxR, hyR + 3 * u, hxR + 1.6 * u, hyR - 7 * u, "#4a3220", 2.2); // torch
      ctx.beginPath();
      ctx.moveTo(hxR + 1.6 * u, hyR - 13.5 * u);
      ctx.quadraticCurveTo(hxR + 4.6 * u, hyR - 9 * u, hxR + 1.6 * u, hyR - 6.6 * u);
      ctx.quadraticCurveTo(hxR - 1.4 * u, hyR - 9 * u, hxR + 1.6 * u, hyR - 13.5 * u);
      ctx.fillStyle = "#ff8a3d"; ctx.fill();
      badge("#4a221a", "flame");
      break;
    }
    case "npc_kolvar": {
      line(hxR + 1 * u, hyR + 9 * u, hxR + 1 * u, hyR - 15 * u, "#3a2a4a", 2.0); // staff
      disc(hxR + 1 * u, hyR - 17.5 * u, 2.7, "#9a5fe0");
      badge("#432a63", "crystal");
      break;
    }
    case "npc_leprechaun": {
      ctx.beginPath(); ctx.ellipse(hxL - 1 * u, hyL + 3 * u, 3.6 * u, 3.0 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#2b2b2b"; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke(); // gold pot
      disc(hxL - 1 * u, hyL + 0.6 * u, 1.6, "#e0b528");
      badge("#2f6b36", "coin");
      break;
    }
    case "npc_villager": {
      const variant = Math.floor(seedHash(seed, 78.233) * 4);
      if (variant === 0) {
        apron("#e8dcc0");
        // Market basket in the left hand with greens poking out.
        ctx.strokeStyle = "#7a5f3a"; ctx.lineWidth = Math.max(0.8, 1.2 * u);
        ctx.beginPath(); ctx.arc(hxL - 1 * u, hyL + 1 * u, 3.4 * u, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#b08954";
        ctx.beginPath();
        ctx.moveTo(hxL - 4.6 * u, hyL + 1 * u); ctx.lineTo(hxL + 2.6 * u, hyL + 1 * u);
        ctx.lineTo(hxL + 1.6 * u, hyL + 6.4 * u); ctx.lineTo(hxL - 3.6 * u, hyL + 6.4 * u);
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
        disc(hxL - 2.4 * u, hyL + 0.6 * u, 1.5, "#5d8a3a");
        disc(hxL + 0.6 * u, hyL + 0.6 * u, 1.4, "#c9573a");
      } else if (variant === 1) {
        // Straw hat + red scarf.
        ctx.fillStyle = "#d9b84e";
        ctx.beginPath(); ctx.ellipse(cx, base - 30.4 * u, 8.2 * u, 2.0 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, base - 30.6 * u, 4.2 * u, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#b23b3b";
        ctx.fillRect(cx - 4.4 * u, base - 23.4 * u, 8.8 * u, 2.4 * u);
        ctx.fillRect(cx + 2.2 * u, base - 21.4 * u, 2.6 * u, 6.5 * u);
      } else if (variant === 2) {
        // Shawl over the shoulders + a tied bundle in the right hand.
        ctx.fillStyle = "#a85a3a";
        ctx.beginPath();
        ctx.moveTo(cx - 6.8 * u, base - 22.5 * u); ctx.lineTo(cx + 6.8 * u, base - 22.5 * u);
        ctx.lineTo(cx, base - 13.5 * u); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, 0.7 * u); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(hxR + 1.4 * u, hyR + 3.4 * u, 3.6 * u, 4.2 * u, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#a8895a"; ctx.fill(); ctx.stroke();
        line(hxR - 1.6 * u, hyR + 0.6 * u, hxR + 4.4 * u, hyR + 6 * u, "#8a7a5a", 1.0);
      } else {
        // Flat cap + satchel on a diagonal strap.
        ctx.fillStyle = darken(pal.robe, 0.35);
        ctx.beginPath(); ctx.ellipse(cx, base - 30.8 * u, 5.6 * u, 2.2 * u, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillRect(cx - 1 * u, base - 30.2 * u, 7.6 * u, 1.5 * u);
        line(cx - 5 * u, base - 22 * u, cx + 5.4 * u, base - 10.5 * u, "#5a4028", 2.0);
        box(cx + 3.4 * u, base - 11.5 * u, 5.6, 5.0, "#7a5230");
      }
      break;
    }
    default:
      if (type.startsWith("npc_")) badge(pal.trim, "dot");
  }
}

function drawHumanoid(
  ctx: CanvasRenderingContext2D,
  type: string,
  cx: number, cy: number,
  zoom: number,
  nowMs: number,
  opts: {
    moving?: boolean;
    playerClass?: string;
    appearance?: PlayerAppearance;
    weaponId?: string | null;
    shieldId?: string | null;
    headId?: string | null;
    /** Saved crest emoji; drawn as a chest emblem, never as emoji. */
    crestEmoji?: string | null;
    seed?: number;
  } = {},
): boolean {
  let pal: HumanoidPalette | undefined;
  if (type === "player") {
    const basePal = PLAYER_PALETTES[opts.playerClass ?? "Hero"] ?? PLAYER_PALETTES.Hero;
    const app = opts.appearance;
    // Head gear shape comes from the equipped item, not the class, so a
    // wizard in a helmet and a warrior in a hood both read correctly.
    // No head item + a chosen hairstyle = hair fully visible.
    const headKind = headKindForItem(opts.headId);
    const headFromItem: HumanoidPalette["head"] =
      headKind === "hood" ? 1
      : headKind === "helmet" || headKind === "mask" ? 2
      : headKind === "hat" || headKind === "wizardHat" || headKind === "cap" ? 3
      : 0; // crown / none: hair shows, crown drawn over it below
    pal = app ? {
      ...basePal,
      robe: app.outfitColor || basePal.robe,
      trim: app.trimColor || basePal.trim,
      skin: app.skinColor || basePal.skin,
      hair: app.hairColor || basePal.hair,
      head: opts.headId ? headFromItem : 0,
    } : basePal;
  } else if (type === "npc_villager") {
    pal = VILLAGER_PALETTES[Math.floor(seedHash(opts.seed ?? 0, 12.9898) * VILLAGER_PALETTES.length)];
  } else if (type.startsWith("npc_")) {
    pal = NPC_PALETTES[type] ?? { robe: "#6b6355", trim: "#c9bfa8", skin: "#e3b58f", hair: "#3a2a1c", head: 0 };
  }
  if (!pal) return false;

  const t = nowMs / 1000;
  const phase = (opts.seed ?? 0) % 7;
  const moving = !!opts.moving;
  // Idle: a slow breath. Walking: a faster bounce and a leg swing.
  const bob = MOTION_REDUCED ? 0
    : (moving ? Math.abs(Math.sin(t * 10)) * 1.6 : Math.sin(t * 1.8 + phase) * 0.6) * zoom;
  const swing = MOTION_REDUCED ? 0 : moving ? Math.sin(t * 10) : 0;
  const base = cy - bob;
  const u = zoom * (pal.small ? 0.82 : 1);
  const ink = "rgba(0,0,0,0.45)";
  const line = Math.max(0.7, u * 0.85);

  ctx.save();
  if (pal.ghost) ctx.globalAlpha = 0.7;

  // Hero cape, behind the body.
  if (type === "player") {
    ctx.beginPath();
    ctx.moveTo(cx - 6 * u, base - 23 * u);
    ctx.quadraticCurveTo(cx - 12 * u, base - 10 * u, cx - 9 * u, base - 1 * u);
    ctx.lineTo(cx + 9 * u, base - 1 * u);
    ctx.quadraticCurveTo(cx + 12 * u, base - 10 * u, cx + 6 * u, base - 23 * u);
    ctx.closePath();
    ctx.fillStyle = darken(pal.trim, 0.35);
    ctx.fill();
    // Trim dye reads on the cape edge, not just the hem.
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(1, line * 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 9 * u, base - 2.2 * u);
    ctx.lineTo(cx + 9 * u, base - 2.2 * u);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(0.8, 1.5 * u);
    ctx.stroke();
  }

  // Legs and boots (ghosts have none).
  if (!pal.ghost) {
    const legSwing = swing * 2 * u;
    ctx.fillStyle = darken(pal.robe, 0.42);
    ctx.fillRect(cx - 4.4 * u + legSwing, base - 7 * u, 3.2 * u, 6 * u);
    ctx.fillRect(cx + 1.2 * u - legSwing, base - 7 * u, 3.2 * u, 6 * u);
    ctx.fillStyle = "#2a2019";
    ctx.fillRect(cx - 4.8 * u + legSwing, base - 1.4 * u, 4 * u, 1.6 * u);
    ctx.fillRect(cx + 0.8 * u - legSwing, base - 1.4 * u, 4 * u, 1.6 * u);
  }

  // Flared robe or tunic, with a lighter hem trim.
  ctx.beginPath();
  ctx.moveTo(cx - 5.6 * u, base - 23 * u);
  ctx.lineTo(cx + 5.6 * u, base - 23 * u);
  ctx.lineTo(cx + 8 * u, base - 5 * u);
  if (pal.ghost) {
    ctx.quadraticCurveTo(cx + 4 * u, base + 2 * u, cx + 2.5 * u, base - 1 * u);
    ctx.quadraticCurveTo(cx + 1 * u, base + 2.5 * u, cx - 1 * u, base - 1 * u);
    ctx.quadraticCurveTo(cx - 3 * u, base + 2 * u, cx - 8 * u, base - 5 * u);
  } else {
    ctx.lineTo(cx - 8 * u, base - 5 * u);
  }
  ctx.closePath();
  ctx.fillStyle = pal.robe;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = line;
  ctx.stroke();

  if (!pal.ghost) {
    ctx.fillStyle = pal.trim;
    ctx.fillRect(cx - 7.6 * u, base - 6.4 * u, 15.2 * u, 1.6 * u);
  }

  if (pal.detail === 1) {
    ctx.fillStyle = "#f2ede2";
    ctx.beginPath();
    ctx.moveTo(cx - 3.6 * u, base - 20 * u);
    ctx.lineTo(cx + 3.6 * u, base - 20 * u);
    ctx.lineTo(cx + 4.8 * u, base - 7 * u);
    ctx.lineTo(cx - 4.8 * u, base - 7 * u);
    ctx.closePath();
    ctx.fill();
  } else if (pal.detail === 2) {
    ctx.fillStyle = pal.trim;
    for (const dy of [-19, -15.5, -12]) {
      ctx.beginPath();
      ctx.arc(cx, base + dy * u, 0.9 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pal.detail === 3) {
    ctx.fillStyle = lighten(pal.robe, 0.28);
    ctx.beginPath(); ctx.ellipse(cx - 6.6 * u, base - 21 * u, 3.2 * u, 2.2 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6.6 * u, base - 21 * u, 3.2 * u, 2.2 * u, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Arms swing opposite the legs.
  const armSwing = -swing * 1.6 * u;
  ctx.fillStyle = darken(pal.robe, 0.18);
  ctx.fillRect(cx - 7.4 * u, base - 20 * u + armSwing, 2.6 * u, 10 * u);
  ctx.fillRect(cx + 4.8 * u, base - 20 * u - armSwing, 2.6 * u, 10 * u);
  ctx.fillStyle = pal.skin;
  ctx.beginPath(); ctx.arc(cx - 6.1 * u, base - 10 * u + armSwing, 1.5 * u, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 6.1 * u, base - 10 * u - armSwing, 1.5 * u, 0, Math.PI * 2); ctx.fill();

  // Hero identity on the chest: origin sash (derived from class) with its
  // hip badge, the chosen crest as a medallion over it, and a trim cape
  // clasp + chain. NPCs keep their plainer silhouettes.
  if (type === "player") {
    const origin = originForClass(opts.playerClass);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 4.6 * u, base - 22 * u);
    ctx.lineTo(cx + 5 * u, base - 9.5 * u);
    ctx.strokeStyle = origin.sashDark;
    ctx.lineWidth = Math.max(1.4, 4.4 * u);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4.6 * u, base - 22 * u);
    ctx.lineTo(cx + 5 * u, base - 9.5 * u);
    ctx.strokeStyle = origin.sash;
    ctx.lineWidth = Math.max(1.1, 3.2 * u);
    ctx.stroke();
    // Origin badge at the hip end of the sash.
    ctx.beginPath();
    ctx.arc(cx + 5 * u, base - 9.5 * u, 2.1 * u, 0, Math.PI * 2);
    ctx.fillStyle = origin.sashDark;
    ctx.fill();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(0.7, 0.9 * u);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 5 * u, base - 9.5 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.fillStyle = "#f5e6c8";
    ctx.fill();
    // Crest medallion, centre chest over the sash.
    drawCrestEmblem(ctx, crestKindForEmoji(opts.crestEmoji), cx, base - 16.5 * u, 3 * u, pal.trim);
    // Cape clasp: trim discs at both shoulders + a chain between them.
    ctx.beginPath();
    ctx.moveTo(cx - 5 * u, base - 22.6 * u);
    ctx.quadraticCurveTo(cx, base - 20.4 * u, cx + 5 * u, base - 22.6 * u);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = Math.max(0.7, 0.9 * u);
    ctx.stroke();
    ctx.fillStyle = pal.trim;
    ctx.beginPath(); ctx.arc(cx - 5 * u, base - 22.6 * u, 1.3 * u, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5 * u, base - 22.6 * u, 1.3 * u, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = "butt";
  }

  // Neck and head.
  const headY = base - 27 * u;
  ctx.fillStyle = pal.skin;
  ctx.fillRect(cx - 1.6 * u, base - 23.6 * u, 3.2 * u, 2.2 * u);
  ctx.beginPath(); ctx.arc(cx, headY, 4.8 * u, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = line;
  ctx.stroke();

  // Hair under head gear: locks/fringe drawn before the hood, helmet or
  // hat, extending below its edge so the chosen style + colour survive
  // equipping head gear. (Bare-headed hair is drawn in the else below.)
  if (type === "player" && pal.head !== 0) {
    const hs = opts.appearance?.hairStyle ?? "short";
    if (hs !== "bald") {
      ctx.fillStyle = pal.hair;
      const lockLen = hs === "long" ? 10.5 : 6.5;
      ctx.beginPath(); ctx.ellipse(cx - 4.5 * u, headY + (lockLen / 2) * u, 1.5 * u, (lockLen / 2) * u, 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 4.5 * u, headY + (lockLen / 2) * u, 1.5 * u, (lockLen / 2) * u, -0.08, 0, Math.PI * 2); ctx.fill();
      if (hs === "ponytail") {
        ctx.beginPath(); ctx.ellipse(cx - 5.6 * u, headY + 4.5 * u, 1.7 * u, 4.6 * u, 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - 4.9 * u, headY - 0.6 * u, 1.1 * u, 0, Math.PI * 2);
        ctx.fillStyle = pal.trim; ctx.fill();
      } else if (hs === "spiky") {
        ctx.beginPath();
        ctx.moveTo(cx - 3.6 * u, headY + 0.4 * u);
        ctx.lineTo(cx - 1.8 * u, headY + 3.2 * u);
        ctx.lineTo(cx, headY + 0.6 * u);
        ctx.lineTo(cx + 1.8 * u, headY + 3.2 * u);
        ctx.lineTo(cx + 3.6 * u, headY + 0.4 * u);
        ctx.lineTo(cx + 3.6 * u, headY - 1.6 * u);
        ctx.lineTo(cx - 3.6 * u, headY - 1.6 * u);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  if (pal.head === 1) {
    // Hood: a cap over the top and a roll at the shoulders.
    ctx.beginPath();
    ctx.arc(cx, headY - 0.4 * u, 5.4 * u, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(cx + 5.2 * u, headY + 2.4 * u);
    ctx.lineTo(cx - 5.2 * u, headY + 2.4 * u);
    ctx.closePath();
    ctx.fillStyle = darken(pal.robe, 0.2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = pal.trim;
    ctx.fillRect(cx - 5 * u, base - 23.2 * u, 10 * u, 1.6 * u);
  } else if (pal.head === 2) {
    // Helmet: dome, brow band and a short nose guard.
    ctx.beginPath();
    ctx.arc(cx, headY - 0.6 * u, 5.2 * u, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = lighten(pal.trim, 0.1);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = darken(pal.trim, 0.25);
    ctx.fillRect(cx - 5.2 * u, headY - 1 * u, 10.4 * u, 1.8 * u);
    ctx.fillRect(cx - 0.8 * u, headY - 0.6 * u, 1.6 * u, 3.4 * u);
  } else if (pal.head === 3) {
    // Wide-brimmed felt hat.
    ctx.fillStyle = darken(pal.robe, 0.35);
    ctx.beginPath(); ctx.ellipse(cx, headY - 2.4 * u, 7.4 * u, 1.9 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, headY - 2.6 * u, 4 * u, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
  } else if (pal.head === 4) {
    // Tall white chef hat.
    ctx.fillStyle = "#f7f3ea";
    ctx.beginPath(); ctx.ellipse(cx, headY - 5 * u, 4.6 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e6ded0";
    ctx.fillRect(cx - 3.4 * u, headY - 4 * u, 6.8 * u, 3.4 * u);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.6, u * 0.7);
    ctx.strokeRect(cx - 3.4 * u, headY - 4 * u, 6.8 * u, 3.4 * u);
  } else if (pal.head === 5) {
    // Tricorn: a wide brim turned up at the sides.
    ctx.fillStyle = darken(pal.robe, 0.4);
    ctx.beginPath(); ctx.ellipse(cx, headY - 2.2 * u, 8 * u, 2.2 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 5.2 * u, headY - 2.4 * u);
    ctx.lineTo(cx, headY - 7.4 * u);
    ctx.lineTo(cx + 5.2 * u, headY - 2.4 * u);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hair styling (customizable on the player via appearance.hairStyle)
    const hairStyle = type === "player" ? (opts.appearance?.hairStyle ?? "short") : "short";
    ctx.fillStyle = pal.hair;
    if (hairStyle === "bald") {
      // Polished scalp shine highlight
      ctx.fillStyle = lighten(pal.skin, 0.28);
      ctx.beginPath();
      ctx.arc(cx - 1.4 * u, headY - 2.3 * u, 1.1 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === "long") {
      // Flowing locks framing the shoulders
      ctx.beginPath();
      ctx.arc(cx, headY - 0.8 * u, 5.1 * u, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(cx + 5.6 * u, headY + 4.8 * u);
      ctx.lineTo(cx + 3.4 * u, headY + 4.8 * u);
      ctx.lineTo(cx + 3.8 * u, headY - 0.4 * u);
      ctx.lineTo(cx - 3.8 * u, headY - 0.4 * u);
      ctx.lineTo(cx - 3.4 * u, headY + 4.8 * u);
      ctx.lineTo(cx - 5.6 * u, headY + 4.8 * u);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === "ponytail") {
      // Top cap + trailing ponytail behind head
      ctx.beginPath();
      ctx.ellipse(cx - 4.8 * u, headY + 1.4 * u, 1.8 * u, 4.0 * u, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, headY - 1 * u, 4.9 * u, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === "spiky") {
      // Jagged anime/heroic spikes
      ctx.beginPath();
      ctx.moveTo(cx - 4.9 * u, headY - 0.8 * u);
      ctx.lineTo(cx - 5.2 * u, headY - 5.5 * u);
      ctx.lineTo(cx - 2.2 * u, headY - 4.2 * u);
      ctx.lineTo(cx, headY - 7.0 * u);
      ctx.lineTo(cx + 2.2 * u, headY - 4.2 * u);
      ctx.lineTo(cx + 5.2 * u, headY - 5.5 * u);
      ctx.lineTo(cx + 4.9 * u, headY - 0.8 * u);
      ctx.closePath();
      ctx.fill();
    } else {
      // Short: a neat cap of hair
      ctx.beginPath();
      ctx.arc(cx, headY - 1 * u, 4.9 * u, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Equipped crown/circlet sits over the hair instead of replacing it.
  if (type === "player" && headKindForItem(opts.headId) === "crown") {
    ctx.fillStyle = "#e0b53c";
    ctx.beginPath();
    ctx.moveTo(cx - 4.4 * u, headY - 3.2 * u);
    ctx.lineTo(cx - 4.8 * u, headY - 7 * u);
    ctx.lineTo(cx - 2 * u, headY - 4.6 * u);
    ctx.lineTo(cx, headY - 8 * u);
    ctx.lineTo(cx + 2 * u, headY - 4.6 * u);
    ctx.lineTo(cx + 4.8 * u, headY - 7 * u);
    ctx.lineTo(cx + 4.4 * u, headY - 3.2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.6, 0.7 * u);
    ctx.stroke();
  }

  // Eyes. The ghost keeps two pale, cold points.
  ctx.fillStyle = pal.ghost ? "#5f93a8" : "#2a1f18";
  ctx.beginPath(); ctx.arc(cx - 1.6 * u, headY + 1 * u, pal.ghost ? 0.8 * u : 0.6 * u, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 1.6 * u, headY + 1 * u, pal.ghost ? 0.8 * u : 0.6 * u, 0, Math.PI * 2); ctx.fill();

  // Role gear: held tool + chest badge / villager outfit (no emoji).
  drawNpcRoleGear(ctx, type, cx, base, u, armSwing, opts.seed ?? 0, pal);

  // Weapon in main hand (right side)
  if (opts.weaponId) {
    const handX = cx + 6.1 * u;
    const handY = base - 10 * u - armSwing;
    const wid = opts.weaponId.toLowerCase();
    if (wid.includes("bow")) {
      ctx.save();
      ctx.strokeStyle = "#5D4037";
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.beginPath();
      ctx.arc(handX + 2 * u, handY, 11 * u, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
      // Bowstring
      ctx.strokeStyle = "rgba(235, 235, 235, 0.85)";
      ctx.lineWidth = Math.max(0.6, 0.9 * u);
      ctx.beginPath();
      ctx.moveTo(handX + 2 * u + Math.cos(-Math.PI * 0.38) * 11 * u, handY + Math.sin(-Math.PI * 0.38) * 11 * u);
      ctx.lineTo(handX + 2 * u + Math.cos(Math.PI * 0.38) * 11 * u, handY + Math.sin(Math.PI * 0.38) * 11 * u);
      ctx.stroke();
      // Arrow
      ctx.strokeStyle = "#A1887F";
      ctx.lineWidth = Math.max(0.7, 1 * u);
      ctx.beginPath();
      ctx.moveTo(handX - 5 * u, handY);
      ctx.lineTo(handX + 11 * u, handY);
      ctx.stroke();
      // Arrow tip
      ctx.fillStyle = "#E0E0E0";
      ctx.beginPath();
      ctx.moveTo(handX + 11 * u, handY - 1.8 * u);
      ctx.lineTo(handX + 14 * u, handY);
      ctx.lineTo(handX + 11 * u, handY + 1.8 * u);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (wid.includes("staff") || wid.includes("wand")) {
      ctx.save();
      ctx.strokeStyle = "#4E342E";
      ctx.lineWidth = Math.max(1.2, 2.2 * u);
      ctx.beginPath();
      ctx.moveTo(handX + 1 * u, handY + 8 * u);
      ctx.lineTo(handX + 2 * u, handY - 17 * u);
      ctx.stroke();
      // Glowing orb
      const orbColor = wid.includes("fire") || wid.includes("cinder") ? "#FF5722"
        : wid.includes("water") || wid.includes("ice") ? "#00E5FF"
        : wid.includes("earth") || wid.includes("sylvan") ? "#4CAF50"
        : "#BA68C8";
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(handX + 2 * u, handY - 18 * u, 3.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFF";
      ctx.lineWidth = Math.max(0.6, 0.8 * u);
      ctx.stroke();
      const glow = 0.4 + Math.sin(nowMs / 250) * 0.25;
      ctx.fillStyle = `rgba(255, 255, 255, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(handX + 2 * u, handY - 18 * u, 5.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Blade / Sword / Scimitar / Dagger / Maul
      ctx.save();
      let bladeColor = "#CFD8DC";
      let edgeColor = "#ECEFF1";
      if (wid.includes("dragon")) { bladeColor = "#C62828"; edgeColor = "#FF8A80"; }
      else if (wid.includes("runite") || wid.includes("rune")) { bladeColor = "#00ACC1"; edgeColor = "#80DEEA"; }
      else if (wid.includes("adamant")) { bladeColor = "#2E7D32"; edgeColor = "#A5D6A7"; }
      else if (wid.includes("mithril")) { bladeColor = "#1565C0"; edgeColor = "#90CAF9"; }
      else if (wid.includes("bronze")) { bladeColor = "#D84315"; edgeColor = "#FFAB91"; }
      else if (wid.includes("iron")) { bladeColor = "#78909C"; edgeColor = "#CFD8DC"; }
      else if (wid.includes("gold")) { bladeColor = "#FFB300"; edgeColor = "#FFF59D"; }
      else if (wid.includes("maul")) { bladeColor = "#546E7A"; edgeColor = "#90A4AE"; }

      // Crossguard
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(handX + 0.5 * u, handY - 1 * u, 2 * u, 5 * u);
      // Blade
      ctx.beginPath();
      ctx.moveTo(handX + 1.5 * u, handY);
      ctx.lineTo(handX + 6.5 * u, handY - 18 * u);
      ctx.lineTo(handX + 8.2 * u, handY - 16.5 * u);
      ctx.lineTo(handX + 3.2 * u, handY + 1.5 * u);
      ctx.closePath();
      ctx.fillStyle = bladeColor;
      ctx.fill();
      // Sharp blade edge
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = Math.max(0.6, 0.9 * u);
      ctx.beginPath();
      ctx.moveTo(handX + 1.5 * u, handY);
      ctx.lineTo(handX + 6.5 * u, handY - 18 * u);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Shield on off-hand (left side)
  if (opts.shieldId) {
    const offHandX = cx - 6.1 * u;
    const offHandY = base - 10 * u + armSwing;
    const sid = opts.shieldId.toLowerCase();
    let shieldMetal = "#546E7A";
    let shieldTrim = "#FFD700";
    if (sid.includes("dragon")) { shieldMetal = "#B71C1C"; shieldTrim = "#FFD700"; }
    else if (sid.includes("rune") || sid.includes("runite")) { shieldMetal = "#00838F"; shieldTrim = "#00E5FF"; }
    else if (sid.includes("adamant")) { shieldMetal = "#1B5E20"; shieldTrim = "#81C784"; }
    else if (sid.includes("mithril")) { shieldMetal = "#0D47A1"; shieldTrim = "#64B5F6"; }
    else if (sid.includes("bronze")) { shieldMetal = "#BF360C"; shieldTrim = "#FFAB91"; }
    else if (sid.includes("anti_dragon") || sid.includes("shield")) { shieldMetal = "#37474F"; shieldTrim = "#FF9800"; }

    ctx.save();
    // Kite shield
    ctx.beginPath();
    ctx.moveTo(offHandX - 4 * u, offHandY - 8 * u);
    ctx.lineTo(offHandX + 4 * u, offHandY - 8 * u);
    ctx.lineTo(offHandX + 3.5 * u, offHandY + 2 * u);
    ctx.lineTo(offHandX, offHandY + 8 * u);
    ctx.lineTo(offHandX - 3.5 * u, offHandY + 2 * u);
    ctx.closePath();
    ctx.fillStyle = shieldMetal;
    ctx.fill();
    ctx.strokeStyle = shieldTrim;
    ctx.lineWidth = Math.max(0.8, 1.4 * u);
    ctx.stroke();
    // Shield boss
    ctx.fillStyle = shieldTrim;
    ctx.beginPath();
    ctx.arc(offHandX, offHandY - 1 * u, 1.8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  return true;
}

function drawInteractiveFixture(
  ctx: CanvasRenderingContext2D,
  type: string,
  cx: number, cy: number,
  TILE_W: number, TILE_H: number,
  zoom: number,
  nowMs: number,
): boolean {
  if (type === "furnace") {
    // Stone furnace kiln with iron arched door and glowing molten coals
    const fw = TILE_W * 0.44;
    const fh = TILE_H * 0.48;
    const fHeight = 32 * zoom;
    drawWallBlock(ctx, cx, cy, fw, fh, fHeight, "#4E342E");
    // Arched firebox door on front
    const doorW = fw * 0.45;
    const doorH = fHeight * 0.45;
    const doorY = cy - doorH * 0.6;
    ctx.fillStyle = "#110D09";
    ctx.beginPath();
    ctx.rect(cx - doorW / 2, doorY - doorH / 2, doorW, doorH);
    ctx.fill();
    // Glowing orange coal fire
    const fireGlow = 0.5 + Math.sin(nowMs / 200) * 0.4;
    const rad = ctx.createRadialGradient(cx, doorY, 0, cx, doorY, doorW * 0.8);
    rad.addColorStop(0, `rgba(255, 235, 59, ${(0.8 + fireGlow * 0.2).toFixed(2)})`);
    rad.addColorStop(0.5, `rgba(255, 87, 34, ${(0.6 + fireGlow * 0.3).toFixed(2)})`);
    rad.addColorStop(1, "rgba(216, 67, 21, 0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(cx, doorY, doorW * 0.7, 0, Math.PI * 2);
    ctx.fill();
    // Iron grate bars
    ctx.strokeStyle = "#212121";
    ctx.lineWidth = Math.max(1, 1.5 * zoom);
    ctx.beginPath();
    ctx.moveTo(cx - doorW * 0.25, doorY - doorH * 0.4); ctx.lineTo(cx - doorW * 0.25, doorY + doorH * 0.4);
    ctx.moveTo(cx + doorW * 0.25, doorY - doorH * 0.4); ctx.lineTo(cx + doorW * 0.25, doorY + doorH * 0.4);
    ctx.stroke();
    // Chimney stack on top
    ctx.fillStyle = "#3E2723";
    ctx.fillRect(cx - 4 * zoom, cy - fHeight - 12 * zoom, 8 * zoom, 12 * zoom);
    return true;
  }

  if (type === "cooking_range") {
    // Cast-iron stove with hot heating element and skillet
    const rw = TILE_W * 0.42;
    const rh = TILE_H * 0.42;
    const rHeight = 24 * zoom;
    drawWallBlock(ctx, cx, cy, rw, rh, rHeight, "#263238");
    // Stove top heating burner (glowing red-hot coil)
    const coilGlow = 0.5 + Math.sin(nowMs / 300) * 0.3;
    ctx.strokeStyle = `rgba(255, 61, 0, ${(0.6 + coilGlow * 0.3).toFixed(2)})`;
    ctx.lineWidth = Math.max(1, 1.8 * zoom);
    ctx.beginPath();
    ctx.arc(cx, cy - rHeight, 7 * zoom, 0, Math.PI * 2);
    ctx.stroke();
    // Cast iron skillet with handle
    ctx.fillStyle = "#1B1B1B";
    ctx.beginPath();
    ctx.ellipse(cx, cy - rHeight, 5.5 * zoom, 3.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#424242";
    ctx.lineWidth = Math.max(1, 1.2 * zoom);
    ctx.beginPath();
    ctx.moveTo(cx + 4.5 * zoom, cy - rHeight);
    ctx.lineTo(cx + 10 * zoom, cy - rHeight - 3 * zoom);
    ctx.stroke();
    return true;
  }

  if (type === "altar") {
    // Holy marble altar dais with purple altar runner and 2 lit candles
    const aw = TILE_W * 0.5;
    const ah = TILE_H * 0.46;
    const aHeight = 22 * zoom;
    drawWallBlock(ctx, cx, cy, aw, ah, aHeight, "#ECEFF1");
    // Royal violet runner
    ctx.fillStyle = "#4A148C";
    ctx.beginPath();
    ctx.moveTo(cx - 7 * zoom, cy - aHeight - 6 * zoom);
    ctx.lineTo(cx + 7 * zoom, cy - aHeight - 6 * zoom);
    ctx.lineTo(cx + 7 * zoom, cy - aHeight + 6 * zoom);
    ctx.lineTo(cx - 7 * zoom, cy - aHeight + 6 * zoom);
    ctx.closePath();
    ctx.fill();
    // Golden sun symbol
    ctx.fillStyle = "#FFD700";
    ctx.beginPath();
    ctx.arc(cx, cy - aHeight, 2.8 * zoom, 0, Math.PI * 2);
    ctx.fill();
    // Two wax candles with flames
    for (const offset of [-14 * zoom, 14 * zoom]) {
      const cxCandle = cx + offset;
      const cyCandle = cy - aHeight;
      ctx.fillStyle = "#FFF8E1";
      ctx.fillRect(cxCandle - 1.5 * zoom, cyCandle - 8 * zoom, 3 * zoom, 8 * zoom);
      // Flame with flicker
      const flick = Math.sin(nowMs / 120 + offset) * 0.8 * zoom;
      ctx.fillStyle = "#FFD54F";
      ctx.beginPath();
      ctx.ellipse(cxCandle + flick * 0.3, cyCandle - 11 * zoom, 1.8 * zoom, 3.2 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 193, 7, 0.25)";
      ctx.beginPath();
      ctx.arc(cxCandle, cyCandle - 11 * zoom, 6 * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (type === "bank_booth") {
    // Dark mahogany counter with brass wicket grille
    const bw = TILE_W * 0.48;
    const bh = TILE_H * 0.44;
    const bHeight = 26 * zoom;
    drawWallBlock(ctx, cx, cy, bw, bh, bHeight, "#3E2723");
    // Brass wicket bars
    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = Math.max(1, 1.4 * zoom);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 4 * zoom, cy - bHeight);
      ctx.lineTo(cx + i * 4 * zoom, cy - bHeight - 12 * zoom);
      ctx.stroke();
    }
    // Top brass railing
    ctx.beginPath();
    ctx.moveTo(cx - 14 * zoom, cy - bHeight - 12 * zoom);
    ctx.lineTo(cx + 14 * zoom, cy - bHeight - 12 * zoom);
    ctx.stroke();
    return true;
  }

  if (type === "net_spot" || type === "fly_fishing_spot" || type === "fishing_spot" || type === "harpoon_spot" || type === "cage_spot") {
    // Water whirlpool ripples with jumping fish
    const ripPhase = (nowMs % 2000) / 2000;
    for (let r = 0; r < 3; r++) {
      const radius = ((ripPhase + r * 0.33) % 1) * 16 * zoom + 4 * zoom;
      const alpha = 1 - (radius / (20 * zoom));
      ctx.strokeStyle = `rgba(128, 222, 234, ${alpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(1, 1.5 * zoom);
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius, radius * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Leaping silver fish arc every 2.4s
    const fishCycle = (nowMs % 2400) / 2400;
    if (fishCycle < 0.45) {
      const ft = fishCycle / 0.45; // 0..1
      const fx = cx - 10 * zoom + ft * 20 * zoom;
      const fy = cy - Math.sin(ft * Math.PI) * 16 * zoom;
      ctx.fillStyle = "#ECEFF1";
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.5 * zoom, 2 * zoom, (ft - 0.5) * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#00BCD4";
      ctx.beginPath();
      ctx.arc(fx + 3 * zoom, fy, 1.2 * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (type === "practice_dummy") {
    // Bound straw target dummy with crossbeam arms and bullseye rings
    const u = zoom;
    // Wood base post
    ctx.fillStyle = "#4E342E";
    ctx.fillRect(cx - 2.5 * u, cy - 26 * u, 5 * u, 26 * u);
    // Crossbeam arms
    ctx.fillRect(cx - 13 * u, cy - 20 * u, 26 * u, 4 * u);
    // Straw chest bundle
    ctx.fillStyle = "#D7CCC8";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 16 * u, 8 * u, 10 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5D4037";
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.stroke();
    // Bullseye rings
    ctx.strokeStyle = "#E53935";
    ctx.lineWidth = Math.max(0.8, 1.3 * u);
    ctx.beginPath();
    ctx.arc(cx, cy - 16 * u, 4.8 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#E53935";
    ctx.beginPath();
    ctx.arc(cx, cy - 16 * u, 1.8 * u, 0, Math.PI * 2);
    ctx.fill();
    // Wrapped head
    ctx.fillStyle = "#BCAAA4";
    ctx.beginPath();
    ctx.arc(cx, cy - 28 * u, 4 * u, 0, Math.PI * 2);
    ctx.fill();
    return true;
  }

  return false;
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  type: string,
  cx: number, cy: number,
  TILE_W: number, TILE_H: number,
  zoom: number,
  nowMs: number,
  entity?: WorldEntity,
): boolean {
  const t = nowMs / 1000;
  const isMoving = !!(entity && (entity as any).path && (entity as any).path.length > 0);
  const bob = MOTION_REDUCED ? 0 : (isMoving ? Math.abs(Math.sin(t * 10)) * 2 : Math.sin(t * 2) * 0.8) * zoom;
  const u = zoom;
  const base = cy - bob;

  if (type === "chicken") {
    // Feathered white chicken with red comb, yellow beak, and wing
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 6 * u, 3 * u);
    // Legs
    ctx.strokeStyle = "#FBC02D";
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 2 * u, base); ctx.lineTo(cx - 2 * u, base - 4 * u);
    ctx.moveTo(cx + 2 * u, base); ctx.lineTo(cx + 2 * u, base - 4 * u);
    ctx.stroke();
    // Plump body
    ctx.fillStyle = "#F5F5F5";
    ctx.beginPath();
    ctx.ellipse(cx, base - 7 * u, 6.5 * u, 5.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E0E0E0";
    ctx.lineWidth = Math.max(0.6, 0.8 * u);
    ctx.stroke();
    // Wing
    ctx.fillStyle = "#EEEEEE";
    ctx.beginPath();
    ctx.ellipse(cx - 1 * u, base - 6.5 * u, 4 * u, 3 * u, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = "#FFF";
    ctx.beginPath();
    ctx.arc(cx + 4.5 * u, base - 11 * u, 3.2 * u, 0, Math.PI * 2);
    ctx.fill();
    // Red comb
    ctx.fillStyle = "#D32F2F";
    ctx.beginPath();
    ctx.arc(cx + 4.5 * u, base - 14 * u, 1.5 * u, 0, Math.PI * 2);
    ctx.arc(cx + 3 * u, base - 13.5 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    // Wattle
    ctx.beginPath();
    ctx.arc(cx + 6 * u, base - 8.5 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    // Yellow beak
    ctx.fillStyle = "#FFA000";
    ctx.beginPath();
    ctx.moveTo(cx + 7.5 * u, base - 11.5 * u);
    ctx.lineTo(cx + 10.5 * u, base - 10.5 * u);
    ctx.lineTo(cx + 7.5 * u, base - 9.5 * u);
    ctx.closePath();
    ctx.fill();
    // Eye
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(cx + 5.5 * u, base - 11.8 * u, 0.7 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "giant_rat") {
    // Sleek dark-furred rodent with red glowing eyes and curved tail
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 9 * u, 4 * u);
    // Sinuous pink tail
    ctx.strokeStyle = "#F48FB1";
    ctx.lineWidth = Math.max(1, 1.4 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 7 * u, base - 4 * u);
    ctx.quadraticCurveTo(cx - 13 * u, base - 10 * u, cx - 16 * u, base - 5 * u);
    ctx.stroke();
    // Arched brown/grey torso
    ctx.fillStyle = "#424242";
    ctx.beginPath();
    ctx.ellipse(cx - 1 * u, base - 5.5 * u, 7.5 * u, 4.8 * u, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Head with snout
    ctx.beginPath();
    ctx.moveTo(cx + 5 * u, base - 8 * u);
    ctx.lineTo(cx + 12 * u, base - 4.5 * u);
    ctx.lineTo(cx + 5 * u, base - 2 * u);
    ctx.closePath();
    ctx.fill();
    // Ears
    ctx.fillStyle = "#616161";
    ctx.beginPath();
    ctx.arc(cx + 4.5 * u, base - 9 * u, 2 * u, 0, Math.PI * 2);
    ctx.fill();
    // Glowing red eye
    ctx.fillStyle = "#FF1744";
    ctx.beginPath();
    ctx.arc(cx + 7.5 * u, base - 6 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();
    // Pink nose
    ctx.fillStyle = "#F48FB1";
    ctx.beginPath();
    ctx.arc(cx + 12 * u, base - 4.5 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "cow") {
    // Spotted black & white dairy cow with curved horns and cloven hooves
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 12 * u, 5 * u);
    // Four sturdy legs
    ctx.fillStyle = "#EEEEEE";
    ctx.fillRect(cx - 8 * u, base - 6 * u, 3 * u, 6 * u);
    ctx.fillRect(cx - 4 * u, base - 6 * u, 3 * u, 6 * u);
    ctx.fillRect(cx + 2 * u, base - 6 * u, 3 * u, 6 * u);
    ctx.fillRect(cx + 6 * u, base - 6 * u, 3 * u, 6 * u);
    // Dark hooves
    ctx.fillStyle = "#212121";
    ctx.fillRect(cx - 8 * u, base - 1.5 * u, 3 * u, 1.5 * u);
    ctx.fillRect(cx - 4 * u, base - 1.5 * u, 3 * u, 1.5 * u);
    ctx.fillRect(cx + 2 * u, base - 1.5 * u, 3 * u, 1.5 * u);
    ctx.fillRect(cx + 6 * u, base - 1.5 * u, 3 * u, 1.5 * u);
    // Body (white)
    ctx.fillStyle = "#FAFAFA";
    ctx.beginPath();
    ctx.roundRect(cx - 10 * u, base - 14 * u, 18 * u, 10 * u, 3 * u);
    ctx.fill();
    // Black patches
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(cx - 5 * u, base - 10 * u, 3.5 * u, 0, Math.PI * 2);
    ctx.arc(cx + 2 * u, base - 8 * u, 3 * u, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = "#FAFAFA";
    ctx.beginPath();
    ctx.arc(cx + 9 * u, base - 13 * u, 4.5 * u, 0, Math.PI * 2);
    ctx.fill();
    // Pink muzzle
    ctx.fillStyle = "#F8BBD0";
    ctx.beginPath();
    ctx.ellipse(cx + 12 * u, base - 11.5 * u, 2.5 * u, 2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Horns
    ctx.strokeStyle = "#FFF59D";
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.beginPath();
    ctx.moveTo(cx + 8 * u, base - 17 * u); ctx.lineTo(cx + 7 * u, base - 19 * u);
    ctx.moveTo(cx + 10 * u, base - 17 * u); ctx.lineTo(cx + 11 * u, base - 19 * u);
    ctx.stroke();
    // Gentle eye
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(cx + 9.5 * u, base - 14 * u, 0.8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "goblin" || type === "goblin_bruiser" || type === "boss_grimjaw" || type === "boss_snagtooth") {
    // Green goblin warrior, bruiser minion, massive Grimjaw warlord, or
    // Snagtooth the first-hour mini-boss (bigger than a scout, no horns).
    const isGrim = type === "boss_grimjaw";
    const isBruiser = type === "goblin_bruiser";
    const sc = isGrim ? 1.45 : type === "boss_snagtooth" ? 1.22 : isBruiser ? 1.18 : 1.0;
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, (isGrim ? 15 : 9) * u, (isGrim ? 7 : 4) * u);
    // Grimjaw battle rage aura ring
    if (isGrim) {
      const ragePulse = 0.4 + Math.sin(t * 4) * 0.3;
      drawDiamondStroke(ctx, cx, cy, TILE_W * 1.1, TILE_H * 1.1, `rgba(255, 23, 68, ${ragePulse.toFixed(2)})`, 2);
    }
    // Legs
    ctx.fillStyle = isGrim ? "#2E4720" : "#33691E";
    ctx.fillRect(cx - 4 * u * sc, base - 6 * u * sc, 3 * u * sc, 6 * u * sc);
    ctx.fillRect(cx + 1 * u * sc, base - 6 * u * sc, 3 * u * sc, 6 * u * sc);
    // Hunched torso
    ctx.fillStyle = isGrim ? "#3E2723" : "#5D4037"; // leather tunic
    ctx.beginPath();
    ctx.roundRect(cx - 6 * u * sc, base - 17 * u * sc, 12 * u * sc, 12 * u * sc, 2 * u);
    ctx.fill();
    // Green arms
    ctx.fillStyle = isGrim ? "#4E7537" : "#689F38";
    ctx.fillRect(cx - 8 * u * sc, base - 16 * u * sc, 2.5 * u * sc, 8 * u * sc);
    ctx.fillRect(cx + 5.5 * u * sc, base - 16 * u * sc, 2.5 * u * sc, 8 * u * sc);
    // Head with pointy ears
    ctx.fillStyle = isGrim ? "#4E7537" : "#689F38";
    ctx.beginPath();
    ctx.arc(cx, base - 21 * u * sc, 5 * u * sc, 0, Math.PI * 2);
    ctx.fill();
    // Pointed ears
    ctx.beginPath();
    ctx.moveTo(cx - 4 * u * sc, base - 21 * u * sc);
    ctx.lineTo(cx - 9 * u * sc, base - 24 * u * sc);
    ctx.lineTo(cx - 4 * u * sc, base - 19 * u * sc);
    ctx.moveTo(cx + 4 * u * sc, base - 21 * u * sc);
    ctx.lineTo(cx + 9 * u * sc, base - 24 * u * sc);
    ctx.lineTo(cx + 4 * u * sc, base - 19 * u * sc);
    ctx.fill();
    // Horned helmet for Grimjaw or leather brow band for regular goblin
    if (isGrim) {
      ctx.fillStyle = "#263238";
      ctx.beginPath();
      ctx.arc(cx, base - 22 * u * sc, 5.2 * u * sc, Math.PI, Math.PI * 2);
      ctx.fill();
      // Curved iron horns
      ctx.strokeStyle = "#ECEFF1";
      ctx.lineWidth = Math.max(1, 2 * u * sc);
      ctx.beginPath();
      ctx.moveTo(cx - 4 * u * sc, base - 23 * u * sc); ctx.lineTo(cx - 8 * u * sc, base - 28 * u * sc);
      ctx.moveTo(cx + 4 * u * sc, base - 23 * u * sc); ctx.lineTo(cx + 8 * u * sc, base - 28 * u * sc);
      ctx.stroke();
    }
    // Eyes: menacing amber for goblin, piercing blood red for Grimjaw
    ctx.fillStyle = isGrim ? "#FF1744" : "#FFEA00";
    ctx.beginPath();
    ctx.arc(cx - 1.8 * u * sc, base - 20 * u * sc, 1 * u * sc, 0, Math.PI * 2);
    ctx.arc(cx + 1.8 * u * sc, base - 20 * u * sc, 1 * u * sc, 0, Math.PI * 2);
    ctx.fill();
    // Jagged cleaver weapon in hand
    ctx.fillStyle = "#78909C";
    ctx.fillRect(cx + 7 * u * sc, base - 24 * u * sc, 3 * u * sc, 14 * u * sc);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(cx + 6 * u * sc, base - 12 * u * sc, 5 * u * sc, 2 * u * sc);
    ctx.restore();
    return true;
  }

  if (type === "giant_spider" || type === "boss_venenatis") {
    // 8-legged articulated arachnid with glowing poison marking and dripping fangs
    const isVen = type === "boss_venenatis";
    const sc = isVen ? 1.4 : 1.0;
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, (isVen ? 18 : 11) * u, (isVen ? 9 : 6) * u);
    // 8 jointed legs
    ctx.strokeStyle = isVen ? "#311B92" : "#212121";
    ctx.lineWidth = Math.max(1, 1.8 * u * sc);
    for (let i = 0; i < 4; i++) {
      const offY = (i - 1.5) * 3 * u * sc;
      const legWave = Math.sin(t * 6 + i) * 1.5 * u * sc;
      // Left legs
      ctx.beginPath();
      ctx.moveTo(cx - 4 * u * sc, base - 6 * u * sc + offY);
      ctx.lineTo(cx - 10 * u * sc, base - 12 * u * sc + offY + legWave);
      ctx.lineTo(cx - 14 * u * sc, base + 2 * u * sc + offY);
      ctx.stroke();
      // Right legs
      ctx.beginPath();
      ctx.moveTo(cx + 4 * u * sc, base - 6 * u * sc + offY);
      ctx.lineTo(cx + 10 * u * sc, base - 12 * u * sc + offY - legWave);
      ctx.lineTo(cx + 14 * u * sc, base + 2 * u * sc + offY);
      ctx.stroke();
    }
    // Bulbous abdomen
    ctx.fillStyle = isVen ? "#1A237E" : "#1B1B1B";
    ctx.beginPath();
    ctx.ellipse(cx - 3 * u * sc, base - 7 * u * sc, 8 * u * sc, 6 * u * sc, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Glowing toxic markings
    ctx.fillStyle = isVen ? "#00E676" : "#FFEB3B";
    ctx.beginPath();
    ctx.ellipse(cx - 3 * u * sc, base - 7 * u * sc, 3 * u * sc, 2 * u * sc, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Cephalothorax
    ctx.fillStyle = isVen ? "#283593" : "#2E2E2E";
    ctx.beginPath();
    ctx.ellipse(cx + 4 * u * sc, base - 6 * u * sc, 4.5 * u * sc, 3.8 * u * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    // Clustered red eyes
    ctx.fillStyle = "#FF1744";
    for (const eyeOff of [-1.5, 0, 1.5]) {
      ctx.beginPath();
      ctx.arc(cx + 7.5 * u * sc, base - 7 * u * sc + eyeOff * u * sc, 0.7 * u * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    // Venom dripping fangs
    ctx.fillStyle = "#76FF03";
    ctx.beginPath();
    ctx.moveTo(cx + 7 * u * sc, base - 4 * u * sc); ctx.lineTo(cx + 9 * u * sc, base - 2 * u * sc); ctx.lineTo(cx + 7 * u * sc, base - 2 * u * sc);
    ctx.moveTo(cx + 7 * u * sc, base - 6 * u * sc); ctx.lineTo(cx + 9 * u * sc, base - 7 * u * sc); ctx.lineTo(cx + 7 * u * sc, base - 7 * u * sc);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "cave_bat" || type === "ember_bat") {
    // Swooping flapping bat with ribbed wings and glowing eyes
    const isEmber = type === "ember_bat";
    ctx.save();
    const wingFlap = Math.sin(t * 8) * 12 * u;
    const hoverY = base - 14 * u + Math.sin(t * 3) * 3 * u;
    drawShadow(ctx, cx, cy + 2 * u, 8 * u, 3.5 * u);
    // Leathery wings
    ctx.fillStyle = isEmber ? "#BF360C" : "#37474F";
    // Left wing
    ctx.beginPath();
    ctx.moveTo(cx, hoverY);
    ctx.quadraticCurveTo(cx - 8 * u, hoverY - 14 * u + wingFlap, cx - 18 * u, hoverY - 4 * u + wingFlap);
    ctx.quadraticCurveTo(cx - 12 * u, hoverY + 6 * u, cx, hoverY + 3 * u);
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.moveTo(cx, hoverY);
    ctx.quadraticCurveTo(cx + 8 * u, hoverY - 14 * u + wingFlap, cx + 18 * u, hoverY - 4 * u + wingFlap);
    ctx.quadraticCurveTo(cx + 12 * u, hoverY + 6 * u, cx, hoverY + 3 * u);
    ctx.fill();
    // Body
    ctx.fillStyle = isEmber ? "#4E342E" : "#263238";
    ctx.beginPath();
    ctx.ellipse(cx, hoverY, 4 * u, 6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pointy ears
    ctx.beginPath();
    ctx.moveTo(cx - 3 * u, hoverY - 4 * u); ctx.lineTo(cx - 4 * u, hoverY - 9 * u); ctx.lineTo(cx - 1 * u, hoverY - 5 * u);
    ctx.moveTo(cx + 3 * u, hoverY - 4 * u); ctx.lineTo(cx + 4 * u, hoverY - 9 * u); ctx.lineTo(cx + 1 * u, hoverY - 5 * u);
    ctx.fill();
    // Glowing eyes
    ctx.fillStyle = isEmber ? "#FF9100" : "#FF1744";
    ctx.beginPath();
    ctx.arc(cx - 1.5 * u, hoverY - 2 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.arc(cx + 1.5 * u, hoverY - 2 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "skeleton" || type === "boss_malakor") {
    // Bleached bone skeleton or Malakor Skeletal Lich Warlord
    const isBoss = type === "boss_malakor";
    const sc = isBoss ? 1.35 : 1.0;
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, (isBoss ? 13 : 8) * u, (isBoss ? 6 : 3.5) * u);
    if (isBoss) {
      // Chilling frost mist
      const frostPulse = 0.35 + Math.sin(t * 3) * 0.25;
      drawDiamond(ctx, cx, cy, TILE_W * 1.05, TILE_H * 1.05, `rgba(0, 229, 255, ${frostPulse.toFixed(2)})`);
    }
    // Bony legs
    ctx.strokeStyle = "#ECEFF1";
    ctx.lineWidth = Math.max(1, 1.8 * u * sc);
    ctx.beginPath();
    ctx.moveTo(cx - 3 * u * sc, base); ctx.lineTo(cx - 3 * u * sc, base - 8 * u * sc);
    ctx.moveTo(cx + 3 * u * sc, base); ctx.lineTo(cx + 3 * u * sc, base - 8 * u * sc);
    ctx.stroke();
    // Spine & rib cage
    ctx.beginPath();
    ctx.moveTo(cx, base - 8 * u * sc); ctx.lineTo(cx, base - 19 * u * sc);
    ctx.stroke();
    // Ribs
    for (let r = 0; r < 4; r++) {
      const ry = base - (11 + r * 2.2) * u * sc;
      ctx.beginPath();
      ctx.ellipse(cx, ry, (isBoss ? 6.5 : 5) * u * sc, 1.5 * u * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Boss Malakor regal purple mantle
    if (isBoss) {
      ctx.fillStyle = "#4A148C";
      ctx.beginPath();
      ctx.moveTo(cx - 7 * u * sc, base - 18 * u * sc);
      ctx.lineTo(cx + 7 * u * sc, base - 18 * u * sc);
      ctx.lineTo(cx + 8 * u * sc, base - 5 * u * sc);
      ctx.lineTo(cx - 8 * u * sc, base - 5 * u * sc);
      ctx.closePath();
      ctx.fill();
    }
    // Skull
    ctx.fillStyle = "#FAFAFA";
    ctx.beginPath();
    ctx.arc(cx, base - 23 * u * sc, 4.5 * u * sc, 0, Math.PI * 2);
    ctx.fill();
    // Jaw
    ctx.fillRect(cx - 2.5 * u * sc, base - 19.5 * u * sc, 5 * u * sc, 2.5 * u * sc);
    // Malakor Crown
    if (isBoss) {
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(cx - 4.5 * u * sc, base - 27 * u * sc, 9 * u * sc, 2.5 * u * sc);
      ctx.beginPath();
      ctx.moveTo(cx - 4.5 * u * sc, base - 27 * u * sc); ctx.lineTo(cx - 2.5 * u * sc, base - 30 * u * sc); ctx.lineTo(cx, base - 27 * u * sc);
      ctx.lineTo(cx + 2.5 * u * sc, base - 30 * u * sc); ctx.lineTo(cx + 4.5 * u * sc, base - 27 * u * sc);
      ctx.fill();
    }
    // Glowing cyan soulfire eyes
    ctx.fillStyle = "#BFE8DC";
    ctx.beginPath();
    ctx.arc(cx - 1.6 * u * sc, base - 23 * u * sc, 1.1 * u * sc, 0, Math.PI * 2);
    ctx.arc(cx + 1.6 * u * sc, base - 23 * u * sc, 1.1 * u * sc, 0, Math.PI * 2);
    ctx.fill();
    // Weapon: Sword
    ctx.fillStyle = isBoss ? "#4A148C" : "#90A4AE";
    ctx.fillRect(cx + 6 * u * sc, base - 25 * u * sc, 2.5 * u * sc, 16 * u * sc);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(cx + 4.5 * u * sc, base - 12 * u * sc, 5.5 * u * sc, 2 * u * sc);
    ctx.restore();
    return true;
  }

  if (type === "boss_elvarg" || type === "boss_embermaw" || type === "boss_magmaw" || type === "boss_tztok_jad" || type === "cinder_whelp") {
    // Colossal Fire Dragon / Magma Titan or swift Cinder Whelp minion
    const isWhelp = type === "cinder_whelp";
    const ds = isWhelp ? 0.56 : 1.0;
    ctx.save();
    if (isWhelp) {
      ctx.translate(cx, cy);
      ctx.scale(ds, ds);
      ctx.translate(-cx, -cy);
    }
    drawShadow(ctx, cx, cy + 4 * u, 22 * u, 10 * u);
    const wingSway = Math.sin(t * 3) * 6 * u;
    // Massive Dragon Wings
    ctx.fillStyle = "#B71C1C";
    // Left Wing
    ctx.beginPath();
    ctx.moveTo(cx - 6 * u, base - 16 * u);
    ctx.quadraticCurveTo(cx - 24 * u, base - 38 * u + wingSway, cx - 36 * u, base - 20 * u + wingSway);
    ctx.quadraticCurveTo(cx - 24 * u, base - 6 * u, cx - 6 * u, base - 8 * u);
    ctx.fill();
    ctx.strokeStyle = "#5C1D1D";
    ctx.lineWidth = Math.max(1, 2 * u);
    ctx.stroke();
    // Right Wing
    ctx.beginPath();
    ctx.moveTo(cx + 6 * u, base - 16 * u);
    ctx.quadraticCurveTo(cx + 24 * u, base - 38 * u + wingSway, cx + 36 * u, base - 20 * u + wingSway);
    ctx.quadraticCurveTo(cx + 24 * u, base - 6 * u, cx + 6 * u, base - 8 * u);
    ctx.fill();
    ctx.stroke();
    // Muscular draconic body
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.ellipse(cx, base - 12 * u, 12 * u, 14 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Molten Glowing Magma Chest Scales
    const magmaPulse = 0.5 + Math.sin(t * 5) * 0.4;
    const mGrad = ctx.createRadialGradient(cx, base - 12 * u, 0, cx, base - 12 * u, 10 * u);
    mGrad.addColorStop(0, `rgba(255, 235, 59, ${(0.8 + magmaPulse * 0.2).toFixed(2)})`);
    mGrad.addColorStop(0.5, `rgba(255, 87, 34, ${(0.7 + magmaPulse * 0.25).toFixed(2)})`);
    mGrad.addColorStop(1, "rgba(183, 28, 28, 0)");
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.ellipse(cx, base - 12 * u, 8 * u, 10 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Long serpentine neck and head
    ctx.fillStyle = "#37474F";
    ctx.beginPath();
    ctx.moveTo(cx - 5 * u, base - 22 * u);
    ctx.lineTo(cx, base - 32 * u);
    ctx.lineTo(cx + 5 * u, base - 22 * u);
    ctx.fill();
    // Horned dragon skull
    ctx.beginPath();
    ctx.ellipse(cx, base - 32 * u, 7 * u, 5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sweeping horns
    ctx.strokeStyle = "#ECEFF1";
    ctx.lineWidth = Math.max(1, 2.5 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 4 * u, base - 34 * u); ctx.lineTo(cx - 12 * u, base - 42 * u);
    ctx.moveTo(cx + 4 * u, base - 34 * u); ctx.lineTo(cx + 12 * u, base - 42 * u);
    ctx.stroke();
    // Fiery dragon eyes
    ctx.fillStyle = "#FFD600";
    ctx.beginPath();
    ctx.arc(cx - 3 * u, base - 33 * u, 1.4 * u, 0, Math.PI * 2);
    ctx.arc(cx + 3 * u, base - 33 * u, 1.4 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "bloodveld") {
    // Crimson undulating blob with giant dripping tongue
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, 14 * u, 7 * u);
    const squish = Math.sin(t * 4) * 1.5 * u;
    ctx.fillStyle = "#C2185B";
    ctx.beginPath();
    ctx.ellipse(cx, base - 11 * u, 11 * u + squish, 10 * u - squish, 0, 0, Math.PI * 2);
    ctx.fill();
    // Huge pink tongue lolling down
    ctx.fillStyle = "#F48FB1";
    ctx.beginPath();
    ctx.moveTo(cx - 3 * u, base - 10 * u);
    ctx.quadraticCurveTo(cx - 6 * u, base + 2 * u, cx, base + 4 * u);
    ctx.quadraticCurveTo(cx + 6 * u, base + 2 * u, cx + 3 * u, base - 10 * u);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "dark_beast") {
    // Quadruped shadow beast with sweeping spiral horns and purple eyes
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, 15 * u, 6 * u);
    // Legs
    ctx.fillStyle = "#121212";
    ctx.fillRect(cx - 8 * u, base - 7 * u, 3.5 * u, 7 * u);
    ctx.fillRect(cx - 3 * u, base - 7 * u, 3.5 * u, 7 * u);
    ctx.fillRect(cx + 3 * u, base - 7 * u, 3.5 * u, 7 * u);
    ctx.fillRect(cx + 8 * u, base - 7 * u, 3.5 * u, 7 * u);
    // Dark muscular body
    ctx.beginPath();
    ctx.roundRect(cx - 10 * u, base - 16 * u, 20 * u, 11 * u, 3 * u);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.ellipse(cx + 10 * u, base - 15 * u, 5 * u, 4.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spiral horns
    ctx.strokeStyle = "#4A148C";
    ctx.lineWidth = Math.max(1, 2.4 * u);
    ctx.beginPath();
    ctx.arc(cx + 8 * u, base - 20 * u, 6 * u, 0, Math.PI * 1.5);
    ctx.stroke();
    // Glowing violet eyes
    ctx.fillStyle = "#E040FB";
    ctx.beginPath();
    ctx.arc(cx + 12 * u, base - 16 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type.includes("chaos_wisp") || type.includes("chaos_elemental")) {
    // Shimmering celestial cosmic vortex with orbiting motes
    ctx.save();
    const corePulse = 0.6 + Math.sin(t * 6) * 0.35;
    const hover = base - 16 * u + Math.sin(t * 2.5) * 4 * u;
    drawShadow(ctx, cx, cy + 2 * u, 9 * u, 4 * u);
    // Swirling iridescent rings
    ctx.strokeStyle = `rgba(0, 229, 255, ${(corePulse * 0.7).toFixed(2)})`;
    ctx.lineWidth = Math.max(1, 1.8 * u);
    ctx.beginPath();
    ctx.ellipse(cx, hover, 14 * u, 6 * u, t * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(224, 64, 251, ${(corePulse * 0.7).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(cx, hover, 14 * u, 6 * u, -t * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    // Bright white-purple pulsing star core
    const cGrad = ctx.createRadialGradient(cx, hover, 0, cx, hover, 8 * u);
    cGrad.addColorStop(0, "#FFF");
    cGrad.addColorStop(0.4, "#E040FB");
    cGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(cx, hover, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "ember_slug") {
    // Molten lava slug with cooled basalt shell and magma veins
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 10 * u, 5 * u);
    // Molten body
    ctx.fillStyle = "#E65100";
    ctx.beginPath();
    ctx.ellipse(cx, base - 4 * u, 9 * u, 4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Basalt rocky shell
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.ellipse(cx - 2 * u, base - 6 * u, 6 * u, 5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Magma vein cracks
    ctx.strokeStyle = "#FFD600";
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 5 * u, base - 7 * u); ctx.lineTo(cx - 1 * u, base - 5 * u); ctx.lineTo(cx + 2 * u, base - 8 * u);
    ctx.stroke();
    // Glowing eye stalks
    ctx.fillStyle = "#FF9100";
    ctx.beginPath();
    ctx.arc(cx + 7 * u, base - 6 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "bramble_hare") {
    // Band 1–10 swarm family: a quick tan bramble hare.
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 7 * u, 3.4 * u);
    // Hind legs tucked under the body
    ctx.fillStyle = "#6D4C41";
    ctx.beginPath();
    ctx.ellipse(cx - 3 * u, base - 2.5 * u, 4.6 * u, 3.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = "#8D6E63";
    ctx.beginPath();
    ctx.ellipse(cx, base - 6 * u, 6 * u, 4.4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pale belly
    ctx.fillStyle = "#D7CCC8";
    ctx.beginPath();
    ctx.ellipse(cx + 0.8 * u, base - 4.6 * u, 4 * u, 2.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head facing right
    ctx.fillStyle = "#8D6E63";
    ctx.beginPath();
    ctx.ellipse(cx + 5.6 * u, base - 8.4 * u, 3.4 * u, 3.1 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Long ears with pink inner
    ctx.fillStyle = "#8D6E63";
    ctx.beginPath();
    ctx.ellipse(cx + 4.2 * u, base - 14 * u, 1.3 * u, 4.2 * u, -0.22, 0, Math.PI * 2);
    ctx.ellipse(cx + 6.8 * u, base - 13.6 * u, 1.3 * u, 4 * u, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F8BBD0";
    ctx.beginPath();
    ctx.ellipse(cx + 4.3 * u, base - 14 * u, 0.6 * u, 2.8 * u, -0.22, 0, Math.PI * 2);
    ctx.ellipse(cx + 6.8 * u, base - 13.6 * u, 0.6 * u, 2.6 * u, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Cotton tail
    ctx.fillStyle = "#FFF8E1";
    ctx.beginPath();
    ctx.arc(cx - 6.4 * u, base - 6.6 * u, 1.9 * u, 0, Math.PI * 2);
    ctx.fill();
    // Eye and nose
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(cx + 7 * u, base - 8.9 * u, 0.75 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F48FB1";
    ctx.beginPath();
    ctx.arc(cx + 8.9 * u, base - 8.2 * u, 0.55 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "lantern_moth") {
    // Band 1–10 skirmisher: a pale moth that carries a soft lantern glow.
    const pulse = glowPulse(nowMs, cx * 0.01 + cy * 0.013, MOTION_REDUCED);
    const hover = base - 10 * u + (MOTION_REDUCED ? 0 : Math.sin(t * 3.2) * 2 * u);
    drawGlowPool(ctx, cx, cy - 2 * u, 22 * u, pulse, [255, 214, 130]);
    ctx.save();
    drawShadow(ctx, cx, cy + 1 * u, 5 * u, 2.4 * u);
    const flap = MOTION_REDUCED ? 0.55 : 0.35 + Math.abs(Math.sin(t * 12)) * 0.65;
    // Upper wings — pale with warm tips
    ctx.fillStyle = "rgba(255, 241, 200, 0.92)";
    ctx.beginPath();
    ctx.ellipse(cx - 4.6 * u * flap - 1.4 * u, hover - 2.6 * u, 5.4 * u * flap, 3.6 * u, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 4.6 * u * flap + 1.4 * u, hover - 2.6 * u, 5.4 * u * flap, 3.6 * u, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Lower wings, smaller and deeper amber
    ctx.fillStyle = "rgba(255, 183, 77, 0.85)";
    ctx.beginPath();
    ctx.ellipse(cx - 3.4 * u * flap - 1.2 * u, hover + 0.8 * u, 3.6 * u * flap, 2.2 * u, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 3.4 * u * flap + 1.2 * u, hover + 0.8 * u, 3.6 * u * flap, 2.2 * u, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Bright wing spots (the lantern light)
    ctx.fillStyle = "#FFE082";
    ctx.beginPath();
    ctx.arc(cx - 5 * u * flap - 1.4 * u, hover - 3 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.arc(cx + 5 * u * flap + 1.4 * u, hover - 3 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();
    // Fuzzy body and head
    ctx.fillStyle = "#4E342E";
    ctx.beginPath();
    ctx.ellipse(cx, hover, 1.9 * u, 4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, hover - 4.2 * u, 1.7 * u, 0, Math.PI * 2);
    ctx.fill();
    // Antennae
    ctx.strokeStyle = "#FFD54F";
    ctx.lineWidth = Math.max(0.6, 0.9 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 0.7 * u, hover - 5.6 * u); ctx.lineTo(cx - 2.6 * u, hover - 8.2 * u);
    ctx.moveTo(cx + 0.7 * u, hover - 5.6 * u); ctx.lineTo(cx + 2.6 * u, hover - 8.2 * u);
    ctx.stroke();
    // Glowing eyes
    ctx.fillStyle = "#FFE082";
    ctx.beginPath();
    ctx.arc(cx - 0.7 * u, hover - 4.3 * u, 0.45 * u, 0, Math.PI * 2);
    ctx.arc(cx + 0.7 * u, hover - 4.3 * u, 0.45 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "elite_brambleback") {
    // Band 1–10 elite: Old Brambleback, a massive bramble boar (about 1.6x
    // the width of a band mob so the elite read holds at 860x400).
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, 16 * u, 6 * u);
    // Stocky legs
    ctx.fillStyle = "#3E2723";
    ctx.beginPath();
    ctx.rect(cx - 9 * u, base - 7 * u, 4 * u, 8 * u);
    ctx.rect(cx - 1 * u, base - 6 * u, 4 * u, 7 * u);
    ctx.rect(cx + 9 * u, base - 6 * u, 4 * u, 7 * u);
    ctx.fill();
    // Heavy body with shoulder hump
    ctx.fillStyle = "#5D4037";
    ctx.beginPath();
    ctx.ellipse(cx - 2 * u, base - 12 * u, 14 * u, 9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lighter shaggy back
    ctx.fillStyle = "#795548";
    ctx.beginPath();
    ctx.ellipse(cx - 4 * u, base - 16 * u, 10 * u, 5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bramble bristles along the spine
    ctx.strokeStyle = "#2E7D32";
    ctx.lineWidth = Math.max(1, 1.6 * u);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const bx = cx - 12 * u + i * 4 * u;
      const by = base - (22 - i * 1.1) * u;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 1.2 * u, by - 3.2 * u);
    }
    ctx.stroke();
    // Head facing right
    ctx.fillStyle = "#4E342E";
    ctx.beginPath();
    ctx.ellipse(cx + 11 * u, base - 12 * u, 7 * u, 6.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Snout
    ctx.fillStyle = "#8D6E63";
    ctx.beginPath();
    ctx.ellipse(cx + 17 * u, base - 10.4 * u, 3.6 * u, 3 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Curved ivory tusks (the Brambleback Tusk drop)
    ctx.fillStyle = "#FFF8E1";
    ctx.strokeStyle = "#D7CCC8";
    ctx.lineWidth = Math.max(0.7, 1 * u);
    ctx.beginPath();
    ctx.moveTo(cx + 16 * u, base - 8 * u);
    ctx.quadraticCurveTo(cx + 21 * u, base - 7 * u, cx + 22 * u, base - 13 * u);
    ctx.quadraticCurveTo(cx + 19 * u, base - 8.4 * u, cx + 14.6 * u, base - 8 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 12.4 * u, base - 7.4 * u);
    ctx.quadraticCurveTo(cx + 15 * u, base - 5.4 * u, cx + 14 * u, base - 2 * u);
    ctx.quadraticCurveTo(cx + 13 * u, base - 5.6 * u, cx + 10.6 * u, base - 7.6 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Eye and ear
    ctx.fillStyle = "#FF7043";
    ctx.beginPath();
    ctx.arc(cx + 13 * u, base - 14.4 * u, 1 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3E2723";
    ctx.beginPath();
    ctx.moveTo(cx + 7 * u, base - 17 * u);
    ctx.lineTo(cx + 5.4 * u, base - 21.6 * u);
    ctx.lineTo(cx + 10 * u, base - 18.4 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (type === "boss_hearth_wisp") {
    // Summonable mini-boss: a bound hearth flame, larger than any band mob,
    // with a warm glow pool and a white-hot core.
    const pulse = glowPulse(nowMs, cx * 0.011 + cy * 0.017, MOTION_REDUCED);
    const flick = MOTION_REDUCED ? 0 : Math.sin(t * 7.5) * 1.6 * u;
    const hover = base - 22 * u + (MOTION_REDUCED ? 0 : Math.sin(t * 2.6) * 2.4 * u);
    drawGlowPool(ctx, cx, cy - 2 * u, 34 * u, pulse, [255, 170, 70]);
    ctx.save();
    drawShadow(ctx, cx, cy + 2 * u, 10 * u, 4.4 * u);
    // Outer flame
    ctx.fillStyle = "rgba(255, 111, 0, 0.92)";
    ctx.beginPath();
    ctx.moveTo(cx, hover - 20 * u - flick);
    ctx.quadraticCurveTo(cx + 12 * u, hover - 6 * u, cx + 8.4 * u, hover + 5 * u);
    ctx.quadraticCurveTo(cx + 5 * u, hover + 12 * u, cx, hover + 12.4 * u);
    ctx.quadraticCurveTo(cx - 5 * u, hover + 12 * u, cx - 8.4 * u, hover + 5 * u);
    ctx.quadraticCurveTo(cx - 12 * u, hover - 6 * u, cx, hover - 20 * u - flick);
    ctx.closePath();
    ctx.fill();
    // Middle flame
    ctx.fillStyle = "#FFB300";
    ctx.beginPath();
    ctx.moveTo(cx, hover - 11 * u + flick * 0.6);
    ctx.quadraticCurveTo(cx + 6.6 * u, hover - 1 * u, cx + 4.6 * u, hover + 5.6 * u);
    ctx.quadraticCurveTo(cx, hover + 10 * u, cx - 4.6 * u, hover + 5.6 * u);
    ctx.quadraticCurveTo(cx - 6.6 * u, hover - 1 * u, cx, hover - 11 * u + flick * 0.6);
    ctx.closePath();
    ctx.fill();
    // White-hot core
    ctx.fillStyle = "#FFF3C4";
    ctx.beginPath();
    ctx.ellipse(cx, hover + 2.4 * u, 2.8 * u, 4.6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two old ember eyes
    ctx.fillStyle = "#4E2600";
    ctx.beginPath();
    ctx.arc(cx - 2.2 * u, hover + 1.2 * u, 0.85 * u, 0, Math.PI * 2);
    ctx.arc(cx + 2.2 * u, hover + 1.2 * u, 0.85 * u, 0, Math.PI * 2);
    ctx.fill();
    // Floating sparks
    ctx.fillStyle = "#FFE082";
    ctx.beginPath();
    ctx.arc(cx - 10 * u, hover - 6 * u + Math.sin(t * 3 + 1) * 2 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.arc(cx + 10.4 * u, hover - 2 * u + Math.sin(t * 3.6 + 2) * 2 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

function drawGroundLoot(
  ctx: CanvasRenderingContext2D,
  def: any,
  item: any,
  cx: number, cy: number,
  zoom: number,
  nowMs: number,
): boolean {
  const u = zoom;
  const iid = (item.itemId ?? "").toLowerCase();
  const cat = def?.category ?? "";

  if (iid === "coins") {
    // Stack of golden minted coins with sparkling glint
    ctx.save();
    const stackCount = item.qty >= 1000 ? 5 : item.qty >= 100 ? 4 : item.qty >= 25 ? 3 : 2;
    for (let s = 0; s < stackCount; s++) {
      const sy = cy - s * 2.5 * u;
      // Coin edge (dark gold)
      ctx.fillStyle = "#FFA000";
      ctx.beginPath();
      ctx.ellipse(cx, sy + 1 * u, 5.5 * u, 2.8 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      // Coin face (bright yellow gold)
      ctx.fillStyle = "#FFD700";
      ctx.beginPath();
      ctx.ellipse(cx, sy, 5.2 * u, 2.5 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      // Coin rim bevel
      ctx.strokeStyle = "#FFF9C4";
      ctx.lineWidth = Math.max(0.6, 0.8 * u);
      ctx.stroke();
    }
    // Star glint
    const glint = (nowMs % 1500) / 1500;
    if (glint < 0.25) {
      const ga = Math.sin((glint / 0.25) * Math.PI);
      ctx.fillStyle = `rgba(255, 255, 255, ${ga.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx - 2 * u, cy - stackCount * 2.5 * u, 1.8 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return true;
  }

  if (iid.includes("rune") && !iid.includes("scimitar") && !iid.includes("plate") && !iid.includes("helm")) {
    // Carved rune tablet with glowing elemental glyph
    ctx.save();
    const ry = cy - 4 * u;
    // Stone tablet
    ctx.fillStyle = "#78909C";
    ctx.beginPath();
    ctx.ellipse(cx, ry, 6 * u, 6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#455A64";
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.stroke();
    // Inner bevel
    ctx.fillStyle = "#546E7A";
    ctx.beginPath();
    ctx.arc(cx, ry, 4.5 * u, 0, Math.PI * 2);
    ctx.fill();
    // Glowing glyph
    let runeColor = "#00E5FF";
    if (iid.includes("fire") || iid.includes("cinder")) runeColor = "#FF3D00";
    else if (iid.includes("water") || iid.includes("mind")) runeColor = "#00B0FF";
    else if (iid.includes("earth") || iid.includes("nature")) runeColor = "#00E676";
    else if (iid.includes("chaos") || iid.includes("blood") || iid.includes("death")) runeColor = "#D500F9";
    ctx.fillStyle = runeColor;
    ctx.beginPath();
    ctx.arc(cx, ry, 2.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (cat === "POTION" || iid.includes("potion")) {
    // Glass potion flask with translucent coloured fluid and cork
    ctx.save();
    const py = cy - 6 * u;
    // Glass vial bulb
    let liquidColor = "#E53935"; // red heal
    if (iid.includes("prayer") || iid.includes("radiance")) liquidColor = "#00E5FF";
    else if (iid.includes("combat") || iid.includes("strength")) liquidColor = "#43A047";
    else if (iid.includes("super")) liquidColor = "#BA68C8";
    // Liquid
    ctx.fillStyle = liquidColor;
    ctx.beginPath();
    ctx.arc(cx, py + 1 * u, 4.8 * u, 0, Math.PI * 2);
    ctx.fill();
    // Glass shine
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.beginPath();
    ctx.arc(cx - 1.5 * u, py, 3.2 * u, Math.PI * 0.8, Math.PI * 1.4);
    ctx.stroke();
    // Neck
    ctx.fillStyle = "rgba(224, 224, 224, 0.85)";
    ctx.fillRect(cx - 1.5 * u, py - 6 * u, 3 * u, 3 * u);
    // Cork stopper
    ctx.fillStyle = "#8D6E63";
    ctx.fillRect(cx - 1.8 * u, py - 8 * u, 3.6 * u, 2.2 * u);
    ctx.restore();
    return true;
  }

  if (cat === "WEAPON" || iid.includes("sword") || iid.includes("scimitar") || iid.includes("bow") || iid.includes("staff")) {
    // Angled metallic weapon prop on ground
    ctx.save();
    let blade = "#CFD8DC";
    let hilt = "#FFD700";
    if (iid.includes("dragon")) blade = "#D32F2F";
    else if (iid.includes("runite") || iid.includes("rune")) blade = "#00ACC1";
    else if (iid.includes("adamant")) blade = "#2E7D32";
    else if (iid.includes("mithril")) blade = "#1565C0";
    else if (iid.includes("bronze")) blade = "#D84315";
    // Angled blade
    ctx.strokeStyle = blade;
    ctx.lineWidth = Math.max(1, 2.5 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 6 * u, cy + 2 * u);
    ctx.lineTo(cx + 7 * u, cy - 10 * u);
    ctx.stroke();
    // Crossguard & pommel
    ctx.strokeStyle = hilt;
    ctx.lineWidth = Math.max(1, 1.8 * u);
    ctx.beginPath();
    ctx.moveTo(cx - 7 * u, cy - 1 * u);
    ctx.lineTo(cx - 3 * u, cy + 4 * u);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (iid.includes("casket") || iid.includes("chest")) {
    // Ornate treasure chest on ground
    ctx.save();
    const cw = 11 * u, ch = 8 * u;
    ctx.fillStyle = "#5D4037";
    ctx.fillRect(cx - cw / 2, cy - ch, cw, ch);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(cx - cw / 2, cy - ch + 2 * u, cw, 2 * u);
    // Gold padlock
    ctx.fillStyle = "#FFC107";
    ctx.beginPath();
    ctx.arc(cx, cy - ch / 2, 1.8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (iid.includes("ore") || iid.includes("bar")) {
    // Sparkling metal ingot or rough ore geode chunk
    ctx.save();
    const isBar = iid.includes("bar");
    let oreColor = "#B0BEC5";
    if (iid.includes("gold")) oreColor = "#FFD700";
    else if (iid.includes("copper")) oreColor = "#D84315";
    else if (iid.includes("iron")) oreColor = "#78909C";
    else if (iid.includes("mithril")) oreColor = "#1976D2";
    else if (iid.includes("adamant")) oreColor = "#388E3C";
    else if (iid.includes("runite") || iid.includes("rune")) oreColor = "#00ACC1";

    if (isBar) {
      // Ingot bar shape
      ctx.fillStyle = oreColor;
      ctx.beginPath();
      ctx.moveTo(cx - 6 * u, cy - 2 * u);
      ctx.lineTo(cx - 4 * u, cy - 6 * u);
      ctx.lineTo(cx + 4 * u, cy - 6 * u);
      ctx.lineTo(cx + 6 * u, cy - 2 * u);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = Math.max(0.6, 0.8 * u);
      ctx.stroke();
    } else {
      // Raw faceted ore chunk
      ctx.fillStyle = "#546E7A";
      ctx.beginPath();
      ctx.moveTo(cx - 5 * u, cy);
      ctx.lineTo(cx - 4 * u, cy - 7 * u);
      ctx.lineTo(cx + 2 * u, cy - 8 * u);
      ctx.lineTo(cx + 5 * u, cy - 2 * u);
      ctx.closePath();
      ctx.fill();
      // Glowing ore flecks
      ctx.fillStyle = oreColor;
      ctx.fillRect(cx - 2 * u, cy - 5 * u, 2.5 * u, 2 * u);
      ctx.fillRect(cx + 1 * u, cy - 3 * u, 2 * u, 1.8 * u);
    }
    ctx.restore();
    return true;
  }

  return false;
}

function drawPetCompanion(
  ctx: CanvasRenderingContext2D,
  petId: string,
  cx: number, cy: number,
  zoom: number,
  nowMs: number,
): boolean {
  const t = nowMs / 1000;
  const u = zoom;
  const bob = MOTION_REDUCED ? 0 : Math.sin(t * 3.5) * 3 * u;
  const base = cy - bob;
  const pid = petId.toLowerCase();

  if (pid.includes("dragon")) {
    // Adorable baby dragon with tiny flapping wings and hornlets
    ctx.save();
    const wingFlap = Math.sin(t * 9) * 4 * u;
    // Tiny wings
    ctx.fillStyle = "#C62828";
    ctx.beginPath();
    ctx.moveTo(cx - 2 * u, base - 7 * u); ctx.lineTo(cx - 9 * u, base - 12 * u + wingFlap); ctx.lineTo(cx - 4 * u, base - 5 * u);
    ctx.moveTo(cx + 2 * u, base - 7 * u); ctx.lineTo(cx + 9 * u, base - 12 * u + wingFlap); ctx.lineTo(cx + 4 * u, base - 5 * u);
    ctx.fill();
    // Chubby green dragon body
    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.ellipse(cx, base - 5 * u, 5 * u, 4.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head with cute snout
    ctx.beginPath();
    ctx.arc(cx + 3 * u, base - 8 * u, 3.5 * u, 0, Math.PI * 2);
    ctx.fill();
    // Tiny horns
    ctx.strokeStyle = "#FFF59D";
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(cx + 2 * u, base - 11 * u); ctx.lineTo(cx + 1 * u, base - 13 * u);
    ctx.moveTo(cx + 4 * u, base - 11 * u); ctx.lineTo(cx + 5 * u, base - 13 * u);
    ctx.stroke();
    // Big cute eye
    ctx.fillStyle = "#FFD700";
    ctx.beginPath();
    ctx.arc(cx + 4 * u, base - 8.5 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(cx + 4.4 * u, base - 8.5 * u, 0.7 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (pid.includes("skeleton")) {
    // Cute mini bobbing skeleton pet
    ctx.save();
    ctx.fillStyle = "#FAFAFA";
    ctx.beginPath();
    ctx.arc(cx, base - 7 * u, 3.5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 1.5 * u, base - 4 * u, 3 * u, 4 * u);
    // Glowing cyan eyes
    ctx.fillStyle = "#BFE8DC";
    ctx.beginPath();
    ctx.arc(cx - 1.2 * u, base - 7 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.arc(cx + 1.2 * u, base - 7 * u, 0.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (pid.includes("goblin")) {
    // Cute baby goblin with oversized helm
    ctx.save();
    ctx.fillStyle = "#689F38";
    ctx.beginPath();
    ctx.arc(cx, base - 6 * u, 4 * u, 0, Math.PI * 2);
    ctx.fill();
    // Oversized iron pot helm
    ctx.fillStyle = "#455A64";
    ctx.beginPath();
    ctx.arc(cx, base - 8 * u, 4.8 * u, Math.PI, Math.PI * 2);
    ctx.fill();
    // Big amber eyes
    ctx.fillStyle = "#FFD600";
    ctx.beginPath();
    ctx.arc(cx - 1.5 * u, base - 5 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.arc(cx + 1.5 * u, base - 5 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

const OUTDOOR_ZONES = new Set(["starter_isle", "brindle_mainland", "farming_guild", "cindervale_isle"]);

interface RenderObj { depth: number; kind: string; tx: number; ty: number; data?: any }
// Reused each frame: no array allocation at 60fps.
const renderQueue: RenderObj[] = [];
const placedLabelBoxes: LabelBox[] = [];

// Reused points for the tile projection. The pool grows to the busiest frame,
// then every frame writes into the same objects, so the draw loop makes no
// point garbage. Each call hands out a distinct object, so no value is lost.
const ptPool: { x: number; y: number }[] = [];
let ptCount = 0;
function pt(x: number, y: number): { x: number; y: number } {
  let p = ptPool[ptCount];
  if (!p) { p = { x: 0, y: 0 }; ptPool[ptCount] = p; }
  ptCount++;
  p.x = x; p.y = y;
  return p;
}

// Building footprints never change at runtime, so build them once per zone
// instead of once per frame.
interface Footprint { tiles: Set<string>; depth: Map<string, number> }
const footprintCache = new Map<string, Footprint>();
function footprintFor(zone: ZoneDefinition): Footprint {
  const hit = footprintCache.get(zone.id);
  if (hit) return hit;
  const tiles = new Set<string>();
  const depth = new Map<string, number>();
  for (const b of zone.buildings ?? []) {
    const d = (b.x + b.w - 1) + (b.y + b.h - 1) + 0.4;
    for (let x = b.x; x < b.x + b.w; x++)
      for (let y = b.y; y < b.y + b.h; y++) {
        depth.set(`${x},${y}`, d);
        if (x === b.x || x === b.x + b.w - 1 || y === b.y || y === b.y + b.h - 1) {
          tiles.add(`${x},${y}`);
        }
      }
  }
  const rec = { tiles, depth };
  footprintCache.set(zone.id, rec);
  return rec;
}

// Animated-ground and elevated tile lists, built once per zone (tile maps
// never mutate after creation). The frame loop used to rescan every tile
// with a fresh "tx,ty" key to rediscover these; Brindle is 40x40.
const ANIMATED_TILES = new Set<string>(["WATER", "OCEAN_WATER", "LAVA"]);
interface StaticTiles { animated: StaticTile[]; elevated: StaticTile[] }
const staticTilesCache = new Map<string, StaticTiles>();
function staticTilesFor(zone: ZoneDefinition): StaticTiles {
  const hit = staticTilesCache.get(zone.id);
  if (hit) return hit;
  const lists = staticTileLists(
    zone.width, zone.height,
    (tx, ty) => zone.customTileMap.get(`${tx},${ty}`) ?? "GRASS",
    ANIMATED_TILES, ELEVATED_TILES,
  );
  staticTilesCache.set(zone.id, lists);
  return lists;
}

// Pre-shaded tile palette (2026-12-26 perf pass). Pass 1 used to call
// lighten()/darken() for every visible tile on every frame — three
// parseInt calls plus a fresh rgb() string per tile — while this cache sat
// unused. shadeVariation() spans -0.0352..+0.0448, so 17 buckets of 0.005
// cover it; quantising moves a channel by at most 1/255, invisible next to
// the per-tile variation itself. Strings are built once per tile type.
const TILE_SHADE_BUCKETS = 17;
// Per tile type: [shaded, darken(shaded, 0.15), darken(shaded, 0.5)] —
// the water underlay and elevated base Pass 1 derives from the tile colour.
const tileShadeCache = new Map<string, string[][]>();
function tilePalette(tileType: ZoneTileType): string[][] {
  let pal = tileShadeCache.get(tileType);
  if (!pal) {
    const base = TILE_COLORS[tileType] ?? TILE_COLORS.GRASS;
    const shaded: string[] = [];
    for (let i = 0; i < TILE_SHADE_BUCKETS; i++) {
      const s = -0.04 + i * 0.005;
      shaded.push(s >= 0 ? lighten(base, s) : darken(base, -s));
    }
    pal = [shaded, shaded.map(c => darken(c, 0.15)), shaded.map(c => darken(c, 0.5))];
    tileShadeCache.set(tileType, pal);
  }
  return pal;
}
function tileBucket(shade: number): number {
  return Math.max(0, Math.min(TILE_SHADE_BUCKETS - 1,
    Math.round((shade + 0.04) / 0.005)));
}

// Set from the saved setting at the top of every frame. Idle bobbing, tree
// sway, rising damage numbers and fireflies stand still when it is on.
let MOTION_REDUCED = false;

function drawWallBlock(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, height: number, topColor: string) {
  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.lineTo(cx - w / 2, cy - height);
  ctx.lineTo(cx, cy - height + h / 2);
  ctx.lineTo(cx, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = darken(topColor, 0.25);
  ctx.fill();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + w / 2, cy);
  ctx.lineTo(cx + w / 2, cy - height);
  ctx.lineTo(cx, cy - height + h / 2);
  ctx.lineTo(cx, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = darken(topColor, 0.45);
  ctx.fill();

  // Top diamond
  drawDiamond(ctx, cx, cy - height, w, h, topColor);
  drawDiamondStroke(ctx, cx, cy - height, w, h, "rgba(0,0,0,0.25)");

  // Bevel: a sunlit back edge and a shaded front edge make the block read
  // as a solid stone rather than a flat shape.
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - height);
  ctx.lineTo(cx, cy - height - h / 2);
  ctx.lineTo(cx + w / 2, cy - height);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - height);
  ctx.lineTo(cx, cy - height + h / 2);
  ctx.lineTo(cx + w / 2, cy - height);
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.stroke();
}

interface Props {
  state: GameState;
  setState: (updater: (s: GameState) => void) => void;
  forceUpdate: () => void;
  onEntityClick: (entity: WorldEntity) => void;
  onGroundItemClick: (item: any) => void;
  settings: GameSettings;
}

export const GameCanvas: React.FC<Props> = ({ state, setState, forceUpdate, onEntityClick, onGroundItemClick, settings }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const perfRef = useRef<HTMLDivElement>(null);
  const renderScaleRef = useRef(1);
  // Static ground layer (Pass 1) rendered offscreen; see groundCachePlan.
  const groundCacheRef = useRef<{
    canvas: HTMLCanvasElement; key: string; camX: number; camY: number;
  } | null>(null);
  const lastZoomChangeRef = useRef(0);
  const prevWasActiveRef = useRef(false);
  const [showIdleFlash, setShowIdleFlash] = useState(false);
  const [zoom, setZoom] = useState<number>(() => {
    const saved = localStorage.getItem("dq_camera_zoom");
    return saved ? parseFloat(saved) : 1.8;
  });
  const camOffsetRef = useRef({ x: 0, y: 0 });
  const [isPanned, setIsPanned] = useState(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number; camX: number; camY: number } | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(zoom);
  const suppressClickRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const [tileMenu, setTileMenu] = useState<{
    sx: number;
    sy: number;
    w: number;
    h: number;
    tx: number;
    ty: number;
    entities: WorldEntity[];
    items: any[];
    wisp: WispNote | null;
  } | null>(null);
  // Wisp Note reading card + walk-to-wisp intent (tap a far wisp and
  // the hero walks over; the card opens on arrival).
  const [wispCard, setWispCard] = useState<{ note: WispNote; firstRead: boolean; healed: number } | null>(null);
  const wispCardTileRef = useRef<{ x: number; y: number } | null>(null);
  const pendingWispRef = useRef<string | null>(null);
  const xpDropsRef = useRef<{ id: number; text: string; createdAt: number }[]>([]);
  // "Walk to Goal" arrival action (tutorial): armed when a path ends
  // beside the objective target, fired once per sub-target on arrival.
  const goalWalkRef = useRef<{ step: number; actedFor: string | null; retries: number } | null>(null);
  const prevPathRef = useRef<{ x: number; y: number }[] | null>(null);
  const prevTileRef = useRef<{ x: number; y: number } | null>(null);
  const prevSkillsXpRef = useRef<Record<string, number> | null>(null);
  const nextDropIdRef = useRef(1);

  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelLongPress(), [cancelLongPress]);

  const updateZoom = useCallback((newZoom: number) => {
    lastZoomChangeRef.current = Date.now();
    const clamped = Math.min(3.5, Math.max(0.8, +newZoom.toFixed(2)));
    setZoom(clamped);
    localStorage.setItem("dq_camera_zoom", clamped.toString());
  }, []);

  const recenterCamera = useCallback(() => {
    camOffsetRef.current = { x: 0, y: 0 };
    setIsPanned(false);
  }, []);

  useEffect(() => {
    recenterCamera();
  }, [state.zoneId, recenterCamera]);

  useEffect(() => {
    if (state.isMoving && isPanned) {
      recenterCamera();
    }
  }, [state.isMoving, isPanned, recenterCamera]);

  const TILE_W = BASE_TILE_W * zoom;
  const TILE_H = BASE_TILE_H * zoom;
  const WALL_H = BASE_WALL_H * zoom;
  const FENCE_H = BASE_FENCE_H * zoom;

  // Monitor idle state for  Idle Notifier
  useEffect(() => {
    if (!settings.plugins.idleNotifier) return;
    const isPlayerActive = state.path.length > 0 || state.combatTargetId !== null || state.skillingTargetId !== null;
    
    if (prevWasActiveRef.current && !isPlayerActive) {
      setShowIdleFlash(true);
      const timer = setTimeout(() => setShowIdleFlash(false), 1500);
      return () => clearTimeout(timer);
    }
    prevWasActiveRef.current = isPlayerActive;
  }, [state.path.length, state.combatTargetId, state.skillingTargetId, settings.plugins.idleNotifier]);

  // Determine current active objective target entity ID
  let activeTargetId: string | null = null;
  const player = state.player;
  if (state.zoneId === "starter_isle") {
    activeTargetId = tutorialObjectiveEntityId(state);
  } else if (state.zoneId === "brindle_mainland") {
    activeTargetId = activeObjective(state)?.targetEntityId ?? null;
  } else if (state.zoneId === "skeleton_crypt") {
    activeTargetId = "boss_malakor_1";
  } else if (state.zoneId === "dragon_crypt") {
    activeTargetId = "boss_embermaw_1";
  } else if (state.zoneId === "grimjaw_lair") {
    activeTargetId = "boss_grimjaw_1";
  }

  // Walk-to-Goal completes the tutorial objective, not just the walk.
  // The Hud button only sets a path; this watches for a path that ends
  // beside the objective target (or a Walk press while already beside
  // it, which sets an empty path) and acts on arrival — talk, chop,
  // fish, cook, mine, smelt, forge, fight, board — via the same
  // onEntityClick a direct tap uses. Sub-targets within a step chain
  // (fish -> range, copper -> tin -> furnace); a new step needs a new
  // Walk press, and a deliberate walk elsewhere cancels.
  useEffect(() => {
    const objective = tutorialObjectiveTarget(state);
    const step = state.player.tutorialStep ?? 0;
    const pathChanged = prevPathRef.current !== state.path;
    prevPathRef.current = state.path;
    const tileChanged = !prevTileRef.current
      || prevTileRef.current.x !== state.player.tileX
      || prevTileRef.current.y !== state.player.tileY;
    prevTileRef.current = { x: state.player.tileX, y: state.player.tileY };
    if (!objective) { goalWalkRef.current = null; return; }
    const dObj = Math.max(
      Math.abs(state.player.tileX - objective.tileX),
      Math.abs(state.player.tileY - objective.tileY),
    );
    const acting = state.skillingTargetId === objective.id
      || state.combatTargetId === objective.id;
    if (state.path.length > 0) {
      const last = state.path[state.path.length - 1];
      const destBesideObjective = Math.max(
        Math.abs(last.x - objective.tileX), Math.abs(last.y - objective.tileY)) <= 1;
      if (destBesideObjective) {
        if (!goalWalkRef.current || goalWalkRef.current.step !== step) {
          goalWalkRef.current = { step, actedFor: null, retries: 0 };
        }
      } else if (pathChanged) {
        goalWalkRef.current = null; // deliberate walk elsewhere cancels
      }
    } else if (pathChanged && !tileChanged && dObj <= 1 && !acting) {
      // Walk pressed while already beside the target: empty path.
      if (!goalWalkRef.current || goalWalkRef.current.step !== step) {
        goalWalkRef.current = { step, actedFor: null, retries: 0 };
      } else if (goalWalkRef.current.actedFor === objective.id && !objective.depleted) {
        goalWalkRef.current.actedFor = null; // explicit re-press re-acts
      }
    }
    const armed = goalWalkRef.current;
    if (!armed) return;
    if (armed.step !== step) { goalWalkRef.current = null; return; }
    // Combat must not hijack a goal walk: auto-retaliate against a
    // non-objective (the Giant rat en route) is cleared, and the walk
    // or action below resumes. The rat may still nip; it cannot divert.
    if (state.combatTargetId && state.combatTargetId !== objective.id) {
      setState(s => { s.combatTargetId = null; });
    }
    if (acting) { armed.actedFor = objective.id; return; }
    if (armed.actedFor === objective.id) {
      // Once per sub-target: no dialogue re-open loop. Exception: the
      // marked node depleted before yielding (tree fell, no logs) —
      // act on its stand-in instead of stalling.
      const standIn = objective.depleted ? tutorialObjectiveActTarget(state) : null;
      if (!standIn || standIn.id === objective.id
          || state.skillingTargetId === standIn.id || state.path.length > 0) return;
      onEntityClick(standIn);
      return;
    }
    if (state.path.length > 0) return; // still walking there
    if (tileChanged && dObj > 1 && armed.actedFor !== null) {
      goalWalkRef.current = null; // manual step away cancels the chain
      return;
    }
    if (dObj > 1 && ++armed.retries > 60) { goalWalkRef.current = null; return; }
    armed.actedFor = objective.id;
    const actTarget = tutorialObjectiveActTarget(state) ?? objective;
    onEntityClick(actTarget);
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // CSS pixels: the context carries the device-pixel scale.
    const W = canvas.clientWidth, H = canvas.clientHeight;
    // One clock read per frame instead of one per decoration.
    const nowMs = Date.now();
    // Reset the point pool once per frame.
    ptCount = 0;
    MOTION_REDUCED = !!settings.reduceMotion;

    const camX = (state.player.tileX - state.player.tileY) * TILE_W / 2 + camOffsetRef.current.x;
    const camY = (state.player.tileX + state.player.tileY) * TILE_H / 2 + camOffsetRef.current.y;

    const toScreen = (tx: number, ty: number) => pt(
      W / 2 + (tx - ty) * TILE_W / 2 - camX,
      H / 2 + (tx + ty) * TILE_H / 2 - camY,
    );

    // Day/night atmosphere for this frame (gradient lighting, canvasFx.ts);
    // computed once here so the sky, overlay and vignette agree.
    // Inn rest shifts the cosmetic clock (clockOffsetTicks); the sky and
    // town schedules read the same shifted tick so they never disagree.
    const cycleTick = (state.tick + (state.player.clockOffsetTicks ?? 0)) % 300;
    const atm = atmosphereFor(cycleTick, OUTDOOR_ZONES.has(state.zoneId));
    // Sky/void background, tinted by phase; gradient is cached per size.
    drawSkyBackground(ctx, W, H, atm.phase);

    const zone = state.zone;
    // Lantern world (Lane B): derived once per frame from handed-in
    // quests; Brindle/cottage lantern props and arena braziers burn (or
    // stand dark) exactly as the player's oath progress says.
    const lanterns = lanternState(state.player);

    // Building footprints: their wall tiles are drawn as one whole structure
    // below, so the town shows houses and a castle, not rows of wall blocks.
    const { tiles: buildingTiles, depth: buildingDepth } = footprintFor(zone);

    /** One building: walls, a pitched roof, a door, lit windows and a chimney. */
    const drawBuilding = (b: { x: number; y: number; w: number; h: number; style?: string }) => {
      const style = b.style ?? "house";
      const castle = style === "castle";
      const mill = style === "mill";
      const barn = style === "barn";
      // A castle needs low curtain walls, or the near wall hides the courtyard.
      const wallH = castle ? TILE_H * 0.9 : mill ? TILE_H * 2.2 : barn ? TILE_H * 1.5 : TILE_H * 1.35;
      const roofH = TILE_H * 0.9;
      const corner = (tx: number, ty: number) => toScreen(tx - 0.5, ty - 0.5);
      const N = corner(b.x, b.y), E = corner(b.x + b.w, b.y);
      const S = corner(b.x + b.w, b.y + b.h), Wc = corner(b.x, b.y + b.h);
      if (Math.max(N.x, E.x, S.x, Wc.x) < -TILE_W * 2) return;
      if (Math.min(N.x, E.x, S.x, Wc.x) > W + TILE_W * 2) return;
      if (Math.min(N.y, E.y, S.y, Wc.y) > H + TILE_H * 2) return;
      if (Math.max(N.y, E.y, S.y, Wc.y) < -TILE_H * 5) return;

      const up = (p: { x: number; y: number }, d: number) => ({ x: p.x, y: p.y - d });
      const lerp = (a: { x: number; y: number }, c: { x: number; y: number }, t: number) =>
        ({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t });
      const poly = (pts: { x: number; y: number }[], fill: string, stroke?: string) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, zoom); ctx.stroke(); }
      };

      // The hero can stand inside a building: fade its walls so the hero shows.
      const inside = player.tileX >= b.x && player.tileX < b.x + b.w && player.tileY >= b.y && player.tileY < b.y + b.h;
      ctx.save();
      if (inside) ctx.globalAlpha = 0.4;

      // Ground shadow under the whole footprint.
      const sh = { x: (N.x + E.x + S.x + Wc.x) / 4, y: (N.y + E.y + S.y + Wc.y) / 4 };
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y + TILE_H * 0.15, TILE_W * (b.w + b.h) * 0.22, TILE_H * (b.w + b.h) * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fill();

      // Courtyard floor: without it the castle inside could read as a hole.
      if (castle) {
        poly([N, E, S, Wc], "#b9b3a6", "rgba(0,0,0,0.12)");
        // Paving lines across the yard.
        ctx.strokeStyle = "rgba(0,0,0,0.13)";
        ctx.lineWidth = Math.max(1, zoom);
        for (const t of [0.33, 0.66]) {
          const a1 = lerp(N, Wc, t), a2 = lerp(E, S, t);
          ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
          const b1 = lerp(N, E, t), b2 = lerp(Wc, S, t);
          ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
        }
      }

      const stone = castle ? "#8f8c84" : barn ? "#7a5433" : mill ? "#9a958b" : "#8b8274";
      const stoneDark = castle ? "#6d6a63" : barn ? "#5c3e26" : mill ? "#736e66" : "#6a6258";
      const Ew = up(E, wallH), Sw = up(S, wallH), Ww = up(Wc, wallH);

      // Two visible walls.
      poly([Wc, S, Sw, Ww], stone, "rgba(0,0,0,0.28)");
      poly([S, E, Ew, Sw], stoneDark, "rgba(0,0,0,0.28)");

      // Half-timbered walls, from real timber-frame practice: a sill beam at
      // the base, a wall plate at the top, upright posts and two braces, with
      // pale plaster filling the panels.
      const oak = "#4a3524";
      const beamW = Math.max(1.2, 2.2 * zoom);
      const beamLine = (p1: { x: number; y: number }, p2: { x: number; y: number }, colour: string, w: number) => {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.stroke();
      };
      const timber = (baseA: { x: number; y: number }, baseB: { x: number; y: number }, topA: { x: number; y: number }, topB: { x: number; y: number }) => {
        beamLine(baseA, baseB, oak, beamW);
        beamLine(topA, topB, oak, beamW);
        for (const t of [0.25, 0.5, 0.75]) {
          beamLine(lerp(baseA, baseB, t), lerp(topA, topB, t), oak, beamW);
        }
        beamLine(lerp(baseA, baseB, 0.04), lerp(topA, topB, 0.38), oak, beamW);
        beamLine(lerp(baseA, baseB, 0.96), lerp(topA, topB, 0.62), oak, beamW);
      };
      const timbered = !castle && !mill && !barn && style !== "chapel" && style !== "smithy";
      if (timbered) {
        poly([Wc, S, Sw, Ww], "#e0d6c0", "rgba(0,0,0,0.22)");
        poly([S, E, Ew, Sw], "#cdc2ab", "rgba(0,0,0,0.22)");
        timber(Wc, S, Ww, Sw);
        timber(S, E, Sw, Ew);
      }
      if (barn) {
        // Vertical boards and a stone plinth, as on a real timber barn.
        for (let i = 1; i < 11; i++) {
          const t = i / 11;
          beamLine(lerp(Wc, S, t), up(lerp(Wc, S, t), wallH - 2 * zoom), "rgba(0,0,0,0.22)", Math.max(1, zoom));
        }
        poly([Wc, S, up(S, 7 * zoom), up(Wc, 7 * zoom)], "#8a857c");
      }

      const Nw = up(N, wallH);
      if (castle) {
        // Crenellations along both wall tops.
        const merlon = (a: { x: number; y: number }, c: { x: number; y: number }) => {
          for (let t = 0.05; t < 0.9; t += 0.11) {
            const p0 = lerp(a, c, t), p1 = lerp(a, c, t + 0.06);
            poly([p0, p1, up(p1, 10 * zoom), up(p0, 10 * zoom)], "#a5a29a", "rgba(0,0,0,0.25)");
          }
        };
        merlon(Ww, Sw);
        merlon(Sw, Ew);
        // Central keep: a tall tower with a pointed roof.
        const c = { x: (N.x + E.x + S.x + Wc.x) / 4, y: (N.y + E.y + S.y + Wc.y) / 4 };
        const kw = TILE_W * 0.42, kh = TILE_H * 0.42;
        const keepH = wallH * 2.6;
        poly([{ x: c.x - kw, y: c.y }, { x: c.x, y: c.y + kh }, { x: c.x, y: c.y + kh - keepH }, { x: c.x - kw, y: c.y - keepH }], "#94918a", "rgba(0,0,0,0.28)");
        poly([{ x: c.x + kw, y: c.y }, { x: c.x, y: c.y + kh }, { x: c.x, y: c.y + kh - keepH }, { x: c.x + kw, y: c.y - keepH }], "#726f68", "rgba(0,0,0,0.28)");
        poly([{ x: c.x - kw, y: c.y - keepH }, { x: c.x + kw, y: c.y - keepH }, { x: c.x, y: c.y - keepH - TILE_H * 0.95 }], "#4b5566", "rgba(0,0,0,0.3)");
        // Lit slit windows in the keep.
        for (const t of [0.35, 0.65]) {
          poly([
            { x: c.x + kw * (t - 0.08), y: c.y + kh * t - keepH * 0.35 },
            { x: c.x + kw * (t + 0.08), y: c.y + kh * t - keepH * 0.35 },
            { x: c.x + kw * (t + 0.08), y: c.y + kh * t - keepH * 0.55 },
            { x: c.x + kw * (t - 0.08), y: c.y + kh * t - keepH * 0.55 },
          ], "#FFD98A", "#2a1f16");
        }
        // Gate: a dark arch in the south-west wall.
        const g0 = lerp(Wc, S, 0.42), g1 = lerp(Wc, S, 0.58);
        const gateH = wallH * 0.72;
        poly([g0, g1, up(g1, gateH), up(g0, gateH)], "#1b1410", "#2c2118");
        // Banner over the gate.
        const bm = lerp(Wc, S, 0.5);
        poly([
          { x: bm.x - 9 * zoom, y: bm.y - gateH - 26 * zoom },
          { x: bm.x + 9 * zoom, y: bm.y - gateH - 26 * zoom },
          { x: bm.x + 9 * zoom, y: bm.y - gateH - 10 * zoom },
          { x: bm.x, y: bm.y - gateH - 4 * zoom },
          { x: bm.x - 9 * zoom, y: bm.y - gateH - 10 * zoom },
        ], "#8e1f24", "#d4a94a");
      } else if (mill) {
        // Conical cap and four turning sails.
        const crest = up({ x: (N.x + E.x + S.x + Wc.x) / 4, y: (N.y + E.y + S.y + Wc.y) / 4 }, wallH + TILE_H * 1.05);
        poly([Nw, Ew, crest, crest], "#5c6159");
        poly([Ew, Sw, crest, crest], "#4a4f47");
        poly([Nw, Ww, crest, crest], "#383d36");
        poly([Ww, Sw, crest, crest], "#3d423b");
        // Finial on the cap.
        ctx.beginPath();
        ctx.arc(crest.x, crest.y - 3 * zoom, 3 * zoom, 0, Math.PI * 2);
        ctx.fillStyle = "#2f342e";
        ctx.fill();
        const hub = up(lerp(Wc, S, 0.5), wallH * 0.92);
        const spin = (nowMs / 55) % (Math.PI * 2);
        ctx.save();
        ctx.translate(hub.x, hub.y);
        ctx.rotate(spin);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = "rgba(233, 219, 184, 0.96)";
          ctx.fillRect(0, -5 * zoom, 48 * zoom, 10 * zoom);
          ctx.strokeStyle = "#5b4630";
          ctx.lineWidth = Math.max(1, zoom);
          ctx.strokeRect(0, -5 * zoom, 48 * zoom, 10 * zoom);
          // Sail cross bars.
          ctx.beginPath();
          ctx.moveTo(12 * zoom, -5 * zoom); ctx.lineTo(12 * zoom, 5 * zoom);
          ctx.moveTo(28 * zoom, -5 * zoom); ctx.lineTo(28 * zoom, 5 * zoom);
          ctx.stroke();
        }
        ctx.restore();
        ctx.beginPath(); ctx.arc(hub.x, hub.y, 5 * zoom, 0, Math.PI * 2); ctx.fillStyle = "#3a2a1a"; ctx.fill();
        const d0 = lerp(Wc, S, 0.44), d1 = lerp(Wc, S, 0.56);
        poly([up(d0, -2 * zoom), up(d1, -2 * zoom), up(d1, wallH * 0.55), up(d0, wallH * 0.55)], "#4a2c18", "#2a1a0e");
        // Gallery: a timber walkway with rail posts around the tower.
        const galY = wallH * 0.34;
        beamLine(up(Wc, galY), up(S, galY), "#5a4630", Math.max(1, 2.2 * zoom));
        beamLine(up(S, galY), up(E, galY), "#4a3826", Math.max(1, 2.2 * zoom));
        for (let t = 0.06; t < 1; t += 0.11) {
          beamLine(up(lerp(Wc, S, t), galY), up(lerp(Wc, S, t), galY + 7 * zoom), "#4a3826", Math.max(1, zoom));
        }
        for (let t = 0.06; t < 1; t += 0.15) {
          beamLine(up(lerp(S, E, t), galY), up(lerp(S, E, t), galY + 7 * zoom), "#3d2e1f", Math.max(1, zoom));
        }
      } else {
        // Pitched roof: the ridge runs from the west edge to the east edge.
        const L = up(corner(b.x, b.y + b.h / 2), wallH + roofH);
        const Rr = up(corner(b.x + b.w, b.y + b.h / 2), wallH + roofH);
        // Roof planes run from the ridge down to the WALL tops, not the ground.
        poly([Nw, Ew, Rr, L], barn ? "#8a6a3a" : "#8f4a33", "rgba(0,0,0,0.2)"); // far slope
        poly([Nw, Ww, L, L], "#7b7368");                         // west gable
        poly([Ew, Sw, Rr, Rr], "#6a6259");                        // east gable
        poly([L, Rr, Sw, Ww], barn ? "#6f5228" : "#65311f", "rgba(0,0,0,0.3)"); // near slope
        // Ridge tiles.
        poly([up(L, 2 * zoom), up(Rr, 2 * zoom), up(Rr, -2 * zoom), up(L, -2 * zoom)], "#b06a4a", "rgba(0,0,0,0.3)");
        // Roof tile courses: three faint lines across the near slope.
        ctx.strokeStyle = "rgba(0,0,0,0.16)";
        ctx.lineWidth = Math.max(1, zoom);
        for (const t of [0.3, 0.55, 0.8]) {
          const a1 = lerp(L, Ww, t), a2 = lerp(Rr, Sw, t);
          ctx.beginPath();
          ctx.moveTo(a1.x, a1.y);
          ctx.lineTo(a2.x, a2.y);
          ctx.stroke();
        }
        // Chapel: a spire with a cross above the west end of the ridge.
        if (style === "chapel") {
          const sp = lerp(L, Rr, 0.22);
          poly([{ x: sp.x - 10 * zoom, y: sp.y }, { x: sp.x + 10 * zoom, y: sp.y }, { x: sp.x, y: sp.y - TILE_H * 1.5 }], "#4a5568", "rgba(0,0,0,0.3)");
          ctx.strokeStyle = "#e8d48a";
          ctx.lineWidth = Math.max(1, 1.6 * zoom);
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - TILE_H * 1.5);
          ctx.lineTo(sp.x, sp.y - TILE_H * 1.5 - 11 * zoom);
          ctx.moveTo(sp.x - 5 * zoom, sp.y - TILE_H * 1.5 - 7 * zoom);
          ctx.lineTo(sp.x + 5 * zoom, sp.y - TILE_H * 1.5 - 7 * zoom);
          ctx.stroke();
        }
        // Door with a stone frame.
        const d0 = lerp(Wc, S, 0.42), d1 = lerp(Wc, S, 0.58);
        const doorH = wallH * 0.58;
        const doorA = up(d0, -2 * zoom), doorB = up(d1, -2 * zoom), doorC = up(d1, doorH), doorD = up(d0, doorH);
        if (barn) {
          // A barn needs one wide threshing door, not a cottage door.
          poly([doorA, doorB, doorC, doorD], "#3f2614", "#241408");
          beamLine(lerp(doorA, doorB, 0.5), up(lerp(doorA, doorB, 0.5), doorH), "#241408", Math.max(1, 2 * zoom));
          beamLine(up(lerp(doorA, doorB, 0.1), doorH * 0.5), up(lerp(doorA, doorB, 0.9), doorH * 0.5), "#241408", Math.max(1, 2 * zoom));
        } else {
          poly([doorA, doorB, doorC, doorD], "#d8c9a8", "rgba(0,0,0,0.3)");
          poly([lerp(Wc, S, 0.45), lerp(Wc, S, 0.55), up(lerp(Wc, S, 0.55), doorH * 0.9), up(lerp(Wc, S, 0.45), doorH * 0.9)], "#4a2c18", "#2a1a0e");
        }
        // Two lit windows on the shaded wall.
        for (const t of [0.3, 0.72]) {
          const w0 = lerp(S, E, t - 0.07), w1 = lerp(S, E, t + 0.07);
          const yb = wallH * 0.42, yh = wallH * 0.3;
          poly([up(w0, yb), up(w1, yb), up(w1, yb + yh), up(w0, yb + yh)], "#FFD98A", "#33241a");
        }
        // A barn stacks hay beside its doors instead of a chimney.
        if (barn) {
          for (let i = 0; i < 2; i++) {
            const hp2 = lerp(Wc, S, 0.16 + i * 0.12);
            ctx.beginPath();
            ctx.ellipse(hp2.x, hp2.y - 6 * zoom, 9 * zoom, 6 * zoom, 0, 0, Math.PI * 2);
            ctx.fillStyle = "#c9a549";
            ctx.fill();
            ctx.strokeStyle = "#8a6f2c";
            ctx.lineWidth = Math.max(1, zoom);
            ctx.stroke();
          }
        }
        // Chimney with slow smoke.
        const cb = lerp(L, Rr, 0.66);
        poly([
          { x: cb.x - 7 * zoom, y: cb.y - 8 * zoom },
          { x: cb.x + 7 * zoom, y: cb.y - 8 * zoom },
          { x: cb.x + 7 * zoom, y: cb.y - 28 * zoom },
          { x: cb.x - 7 * zoom, y: cb.y - 28 * zoom },
        ], "#6f5b4a", "#3a2f26");
        for (let i = 0; i < 3; i++) {
          const t = ((nowMs / 1600) + i * 0.33) % 1;
          ctx.beginPath();
          ctx.arc(cb.x + Math.sin(t * 6 + i) * 6 * zoom, cb.y - 32 * zoom - t * 40 * zoom, (3 + t * 7) * zoom, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(228, 228, 228, ${(0.20 * (1 - t)).toFixed(2)})`;
          ctx.fill();
        }
      }
      ctx.restore();
    };

    // === PASS 1: Flat ground tiles (static layer cached offscreen) ===
    // The ground is static per zone/zoom/quality, so it renders once into
    // an offscreen canvas covering the viewport plus a margin, and each
    // frame blits it (device-pixel snapped, 1:1 — see groundCachePlan in
    // canvasFx.ts). Walking re-renders only when the camera leaves the
    // margin. The two animated bits — water glitter/sparkle and the lava
    // core, both wholly inside their own tile — draw live over the blit,
    // so the picture is the same as redrawing every tile every frame.
    // Headless Brindle profile (2026-12-26): ~4,315 canvas ops/frame, of
    // which this pass was roughly a third of the paths and half the
    // strokes; the blit replaces it with one drawImage.
    const staticTiles = staticTilesFor(zone);
    const drawGroundStatic = (
      g: CanvasRenderingContext2D, camX0: number, camY0: number, margin: number,
    ) => {
      for (let ty = 0; ty < zone.height; ty++) {
        for (let tx = 0; tx < zone.width; tx++) {
          const sx = W / 2 + (tx - ty) * TILE_W / 2 - camX0;
          const sy = H / 2 + (tx + ty) * TILE_H / 2 - camY0;
          if (sx < -TILE_W - margin || sx > W + TILE_W + margin
            || sy < -TILE_H * 2 - margin || sy > H + TILE_H * 2 + margin) continue;

          const tileType = zone.customTileMap.get(`${tx},${ty}`) ?? "GRASS";
          // Soft per-tile variation so a field does not read as a flat grid.
          // Hash-based (canvasFx.shadeVariation): the old 3-step pattern left
          // visible diagonal stripes across large grass fields.
          const shade = shadeVariation(tx, ty);
          const palette = tilePalette(tileType);
          const bucket = tileBucket(shade);
          const color = palette[0][bucket];

          if (WATER_TILES.has(tileType)) {
            drawDiamond(g, sx, sy, TILE_W, TILE_H, palette[1][bucket]);
            drawDiamond(g, sx, sy, TILE_W - 6 * zoom, TILE_H - 3 * zoom, color);
            drawDiamondStroke(g, sx, sy, TILE_W, TILE_H, "rgba(180, 220, 255, 0.06)");

            // Foam on every edge that touches land, so the shore reads as a shore.
            const isWaterAt = (x: number, y: number) =>
              WATER_TILES.has(zone.customTileMap.get(`${x},${y}`) ?? "GRASS");
            g.strokeStyle = "rgba(226, 244, 255, 0.40)";
            g.lineWidth = Math.max(1, 1.8 * zoom);
            g.beginPath();
            if (!isWaterAt(tx - 1, ty)) { g.moveTo(sx - TILE_W / 2, sy); g.lineTo(sx, sy - TILE_H / 2); }
            if (!isWaterAt(tx, ty - 1)) { g.moveTo(sx, sy - TILE_H / 2); g.lineTo(sx + TILE_W / 2, sy); }
            if (!isWaterAt(tx + 1, ty)) { g.moveTo(sx + TILE_W / 2, sy); g.lineTo(sx, sy + TILE_H / 2); }
            if (!isWaterAt(tx, ty + 1)) { g.moveTo(sx, sy + TILE_H / 2); g.lineTo(sx - TILE_W / 2, sy); }
            g.stroke();
          } else if (tileType === "LAVA") {
            // Heat spill onto the neighbouring floor (static; the animated
            // core is drawn live over the cache).
            drawDiamond(g, sx, sy, TILE_W * 1.1, TILE_H * 1.1, "rgba(255, 120, 20, 0.10)");
            drawDiamond(g, sx, sy, TILE_W, TILE_H, color);
            // Dark cooled crust along the rim.
            drawDiamondStroke(g, sx, sy, TILE_W, TILE_H, "rgba(70, 24, 0, 0.55)", Math.max(1, 2 * zoom));
          } else if (ELEVATED_TILES.has(tileType)) {
            drawDiamond(g, sx, sy, TILE_W, TILE_H, palette[2][bucket]);
          } else {
            drawDiamond(g, sx, sy, TILE_W, TILE_H, color);
            // Bevel: a light back edge and a dark front edge give the floor depth.
            g.beginPath();
            g.moveTo(sx - TILE_W / 2, sy);
            g.lineTo(sx, sy - TILE_H / 2);
            g.lineTo(sx + TILE_W / 2, sy);
            g.strokeStyle = "rgba(255,255,255,0.05)";
            g.lineWidth = Math.max(1, 1.2 * zoom);
            g.stroke();
            g.beginPath();
            g.moveTo(sx - TILE_W / 2, sy);
            g.lineTo(sx, sy + TILE_H / 2);
            g.lineTo(sx + TILE_W / 2, sy);
            g.strokeStyle = "rgba(0,0,0,0.10)";
            g.stroke();

            // Ambient occlusion where the floor meets a wall/fence behind it,
            // so ground tucks under structures instead of butting against them.
            if (settings.videoQuality !== "low") {
              const nwElevated = ELEVATED_TILES.has(zone.customTileMap.get(`${tx - 1},${ty}`) ?? "");
              const neElevated = ELEVATED_TILES.has(zone.customTileMap.get(`${tx},${ty - 1}`) ?? "");
              if (nwElevated || neElevated) {
                drawEdgeShade(g, sx, sy, TILE_W, TILE_H, nwElevated, neElevated);
              }
            }

            // Small ground details: grass blades, a rare flower, grit on stone.
            const n1 = tileNoise(tx, ty, 1);
            const n2 = tileNoise(tx, ty, 2);
            if (tileType === "GRASS" || tileType === "JUNGLE") {
              const gx = sx + (n1 - 0.5) * TILE_W * 0.45;
              const gy = sy + (n2 - 0.5) * TILE_H * 0.45;
              g.strokeStyle = tileType === "JUNGLE" ? "rgba(10,40,10,0.45)" : "rgba(24,60,24,0.40)";
              g.lineWidth = Math.max(1, 1.1 * zoom);
              g.beginPath();
              g.moveTo(gx, gy);
              g.lineTo(gx - 2 * zoom, gy - 4 * zoom);
              g.moveTo(gx + 3 * zoom, gy);
              g.lineTo(gx + 4 * zoom, gy - 5 * zoom);
              g.stroke();
              if (n1 > 0.9) {
                g.fillStyle = "rgba(255, 224, 130, 0.85)";
                g.fillRect(gx + 1 * zoom, gy - 6 * zoom, 2 * zoom, 2 * zoom);
              }
            } else if (n1 > 0.55) {
              g.fillStyle = "rgba(0,0,0,0.10)";
              g.fillRect(sx + (n1 - 0.5) * TILE_W * 0.4, sy + (n2 - 0.5) * TILE_H * 0.4, 2.2 * zoom, 1.4 * zoom);
              // Sun glints on sand and snow.
              if ((tileType === "SAND" || tileType === "BEACH_SAND" || tileType === "SNOW") && n2 > 0.82) {
                g.fillStyle = "rgba(255, 252, 240, 0.55)";
                g.fillRect(sx + (n2 - 0.5) * TILE_W * 0.5, sy + (n1 - 0.5) * TILE_H * 0.5, 1.8 * zoom, 1.2 * zoom);
              }
            }
          }
        }
      }
    };

    {
      const dpr = W > 0 ? canvas.width / W : 1;
      const cacheKey = `${zone.id}|${zoom}|${W}x${H}|${canvas.width}x${canvas.height}|${settings.videoQuality === "low" ? "low" : "std"}`;
      const cache = groundCacheRef.current;
      const plan = groundCachePlan(
        canvas.width, canvas.height, dpr,
        cache && cache.key === cacheKey ? cache.camX - camX : 0,
        cache && cache.key === cacheKey ? cache.camY - camY : 0,
      );
      if (cache && cache.key === cacheKey && plan.covers) {
        ctx.drawImage(cache.canvas, plan.blitX, plan.blitY, plan.blitW, plan.blitH);
      } else if (nowMs - lastZoomChangeRef.current < 160 && cache?.key !== cacheKey) {
        // Mid-pinch the zoom (and so the key) changes every frame; drawing
        // the viewport directly is cheaper than re-rendering the larger
        // cached layer each frame. The cache rebuilds when the pinch settles.
        drawGroundStatic(ctx, camX, camY, 0);
      } else {
        const layer = cache?.canvas ?? document.createElement("canvas");
        if (layer.width !== plan.cacheWDev) layer.width = plan.cacheWDev;
        if (layer.height !== plan.cacheHDev) layer.height = plan.cacheHDev;
        const g = layer.getContext("2d");
        if (g) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, layer.width, layer.height);
          g.setTransform(dpr, 0, 0, dpr, plan.marginDev, plan.marginDev);
          drawGroundStatic(g, camX, camY, plan.marginDev / dpr);
          groundCacheRef.current = { canvas: layer, key: cacheKey, camX, camY };
          const fresh = groundCachePlan(canvas.width, canvas.height, dpr, 0, 0);
          ctx.drawImage(layer, fresh.blitX, fresh.blitY, fresh.blitW, fresh.blitH);
        } else {
          drawGroundStatic(ctx, camX, camY, 0);
        }
      }

      // Animated ground overlay: water glitter/sparkle and the lava core.
      // Precomputed tile list, so this touches only water/lava tiles.
      for (const t of staticTiles.animated) {
        const s = toScreen(t.tx, t.ty);
        if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;
        if (t.type === "LAVA") {
          const glow = 0.5 + Math.sin(nowMs / 380 + (t.tx + t.ty) * 1.1) * 0.5;
          // Bright molten core, smaller than the tile so it keeps its colour.
          drawDiamond(ctx, s.x, s.y, TILE_W * 0.55, TILE_H * 0.3, `rgba(255, 226, 120, ${(0.10 + glow * 0.22).toFixed(3)})`);
        } else {
          // Slow glitter that drifts across the surface.
          const wave = Math.sin(nowMs / 620 + (t.tx + t.ty) * 0.8);
          if (wave > 0.2) {
            const a = (wave - 0.2) * 0.16;
            drawDiamond(ctx, s.x, s.y - TILE_H * 0.07, TILE_W * 0.5, TILE_H * 0.3, `rgba(200, 232, 255, ${a.toFixed(3)})`);
          }
          // Drifting glint on ~1 in 3 water tiles (hash-gated, low-quality
          // and reduced-motion aware) so open water shimmers, not just foam.
          drawWaterSparkle(ctx, s.x, s.y, TILE_W, TILE_H, t.tx, t.ty, nowMs, zoom,
            settings.videoQuality, settings.reduceMotion);
        }
      }
    }

    // === PASS 1.5: Telegraphed Boss Danger Tiles ===
    // Not colour-only: family pattern (hatch/chevrons/dots/zigzag) + icon +
    // countdown on a dark pill; the last tick adds a white double border so
    // urgency reads even for colour-blind players and at phone zoom.
    if (state.dangerTiles) {
      for (const d of state.dangerTiles) {
        const s = toScreen(d.x, d.y);
        const cue = telegraphCue(d.label ?? "", d.explodeTick - state.tick, d.windupTicks ?? 3);
        const pulse = settings.reduceMotion ? 0.34
          : 0.30 + Math.sin(nowMs / (cue.urgent ? 85 : 150)) * 0.18;

        drawDiamond(ctx, s.x, s.y, TILE_W, TILE_H, `rgba(${cue.rgb}, ${pulse})`);
        drawDiamond(ctx, s.x, s.y, TILE_W * cue.progress, TILE_H * cue.progress,
          `rgba(${cue.rgb}, ${Math.min(0.75, 0.35 + cue.progress * 0.4)})`);
        drawTelegraphPattern(ctx, s.x, s.y, TILE_W, TILE_H, cue.pattern, cue.stroke, zoom);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W + 2, TILE_H + 2, cue.stroke, cue.urgent ? 3 : 2);
        if (cue.urgent) {
          drawDiamondStroke(ctx, s.x, s.y, TILE_W - 5, TILE_H - 3, "#FFF", 1.6);
        }

        const text = `${cue.icon} ${cue.countdown}`;
        const fontPx = Math.max(cue.urgent ? 14 : 12, Math.round((cue.urgent ? 13 : 11) * zoom));
        ctx.font = `bold ${fontPx}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = "rgba(0,0,0,0.78)";
        ctx.fillRect(s.x - tw / 2 - 4, s.y - fontPx * 0.62, tw + 8, fontPx * 1.24);
        ctx.strokeStyle = cue.stroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(s.x - tw / 2 - 4, s.y - fontPx * 0.62, tw + 8, fontPx * 1.24);
        ctx.fillStyle = "#FFF";
        ctx.fillText(text, s.x, s.y + 1);
      }
    }

    // === PASS 2: Depth-sorted elevated objects ===
    const queue = renderQueue;
    queue.length = 0;
    // Labels already placed this frame, so a name never lands on another
    // name. Module-level array, reset per frame like renderQueue.
    const placedLabels = placedLabelBoxes;
    placedLabels.length = 0;

    // Precomputed elevated list (staticTilesFor): no full-zone rescan and
    // no per-frame "tx,ty" key allocation for non-wall tiles.
    for (const t of staticTiles.elevated) {
      const s = toScreen(t.tx, t.ty);
      if (s.x < -TILE_W * 2 || s.x > W + TILE_W * 2 || s.y < -TILE_H * 4 || s.y > H + TILE_H * 4) continue;
      if (buildingTiles.has(`${t.tx},${t.ty}`)) continue;
      queue.push({ depth: t.tx + t.ty, kind: "wall", tx: t.tx, ty: t.ty, data: t.type });
    }


    for (const prop of zone.props ?? []) {
      const s = toScreen(prop.tileX, prop.tileY);
      if (s.x < -TILE_W * 3 || s.x > W + TILE_W * 3 || s.y < -TILE_H * 6 || s.y > H + TILE_H * 4) continue;
      queue.push({ depth: prop.tileX + prop.tileY + 0.02, kind: "prop", tx: prop.tileX, ty: prop.tileY, data: prop.id });
    }

    // Which building the hero is inside (if any): its inside NPCs show through.
    const playerBuildingDepth = buildingDepth.get(`${player.tileX},${player.tileY}`);

    const hidePassive = settings.plugins.entityHider;
    for (const e of state.entities) {
      if (e.isDead) continue;
      // Lantern Oath darkness: creatures beyond your light in a dark
      // area are not drawn. Your goal, combat and skilling targets
      // stay visible so a fight or objective never goes invisible.
      if (darkAreaAt(state.zoneId, e.tileX, e.tileY)
          && e.type !== "lantern_shrine"
          && e.id !== activeTargetId && e.type !== activeTargetId
          && e.id !== state.combatTargetId && e.id !== state.skillingTargetId
          && !isTileLit(player.lantern, state.zoneId, player.tileX, player.tileY, e.tileX, e.tileY,
            shrineLightSource(player.sideways, state.zoneId))) {
        continue;
      }
      if (hidePassive && e.isNpc && !e.isCombatNpc && e.type !== "npc_banker" && e.type !== "npc_shopkeeper_general" && e.type !== "npc_shopkeeper_weapons") {
        continue;
      }

      const s = toScreen(e.tileX, e.tileY);
      if (s.x < -TILE_W * 2 || s.x > W + TILE_W * 2 || s.y < -TILE_H * 4 || s.y > H + TILE_H * 4) continue;
      // Creatures inside the building the hero stands in draw after it, so the
      // shopkeeper shows when you walk in. From outside the roof hides them.
      const insideDepth = buildingDepth.get(`${e.tileX},${e.tileY}`);
      const showThrough = insideDepth !== undefined && insideDepth === playerBuildingDepth;
      queue.push({ depth: showThrough ? insideDepth + 0.5 : e.tileX + e.tileY + 0.1, kind: "entity", tx: e.tileX, ty: e.tileY, data: e });
    }

    for (const b of zone.buildings ?? []) {
      const depth = (b.x + b.w - 1) + (b.y + b.h - 1) + 0.4;
      queue.push({ depth, kind: "building", tx: b.x, ty: b.y, data: b });
    }

    for (const f of zone.fields ?? []) {
      const depth = (f.x + f.w - 1) + (f.y + f.h - 1) + 0.25;
      queue.push({ depth, kind: "field", tx: f.x, ty: f.y, data: f });
    }

    for (const item of state.groundItems) {
      // Ground loot in unlit darkness is hidden with everything else.
      if (!isTileLit(player.lantern, state.zoneId, player.tileX, player.tileY, item.tileX, item.tileY,
        shrineLightSource(player.sideways, state.zoneId))) continue;
      const s = toScreen(item.tileX, item.tileY);
      if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;
      queue.push({ depth: item.tileX + item.tileY + 0.05, kind: "item", tx: item.tileX, ty: item.tileY, data: item });
    }

    // Player Follower Pet (render 1 tile behind player)
    if (player.activePet) {
      const petDef = getItem(player.activePet);
      const petTx = player.tileX + (state.path.length > 0 ? -Math.sign(player.tileX - (state.path[0]?.x ?? player.tileX)) : 0);
      const petTy = player.tileY + (state.path.length > 0 ? -Math.sign(player.tileY - (state.path[0]?.y ?? player.tileY)) : 1);
      queue.push({ depth: petTx + petTy + 0.08, kind: "pet", tx: petTx, ty: petTy, data: petDef });
    }

    {
      const pDepth = buildingDepth.get(`${state.player.tileX},${state.player.tileY}`);
      queue.push({ depth: pDepth !== undefined ? pDepth + 0.6 : state.player.tileX + state.player.tileY + 0.1, kind: "player", tx: state.player.tileX, ty: state.player.tileY });
    }


    queue.sort((a, b) => a.depth - b.depth);

    for (const obj of queue) {
      const s = toScreen(obj.tx, obj.ty);
      const cx = s.x, cy = s.y;

      if (obj.kind === "field") {
        // A ploughed field: soil, furrow lines and a row of crops.
        const f = obj.data as { x: number; y: number; w: number; h: number; crop?: string };
        const c1 = toScreen(f.x - 0.5, f.y - 0.5);
        const c2 = toScreen(f.x + f.w - 0.5, f.y - 0.5);
        const c3 = toScreen(f.x + f.w - 0.5, f.y + f.h - 0.5);
        const c4 = toScreen(f.x - 0.5, f.y + f.h - 0.5);
        ctx.beginPath();
        [c1, c2, c3, c4].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = "rgba(96, 72, 46, 0.96)";
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.3)";
        ctx.lineWidth = Math.max(1, zoom);
        ctx.stroke();
        const cropColour = f.crop === "veg" ? "#6fb04d" : "#e6c25a";
        for (let fy = f.y; fy < f.y + f.h; fy++) {
          const fl = toScreen(f.x - 0.5, fy + 0.5);
          const fr = toScreen(f.x + f.w - 0.5, fy + 0.5);
          // Deep furrow between the rows.
          ctx.strokeStyle = "rgba(0,0,0,0.32)";
          ctx.lineWidth = Math.max(1, 1.6 * zoom);
          ctx.beginPath(); ctx.moveTo(fl.x, fl.y); ctx.lineTo(fr.x, fr.y); ctx.stroke();
          for (let fx = f.x; fx < f.x + f.w; fx++) {
            const p = toScreen(fx + 0.5, fy + 0.5);
            ctx.fillStyle = cropColour;
            ctx.fillRect(p.x - 1.2 * zoom, p.y - 3.5 * zoom, 2.4 * zoom, 4 * zoom);
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            ctx.fillRect(p.x - 1.2 * zoom, p.y - 3.5 * zoom, 1 * zoom, 1.5 * zoom);
          }
        }
        // Post and rail fence along the two near edges.
        ctx.strokeStyle = "#8a6a44";
        ctx.lineWidth = Math.max(1, 1.6 * zoom);
        ctx.beginPath();
        ctx.moveTo(c4.x, c4.y); ctx.lineTo(c3.x, c3.y);
        ctx.moveTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
        ctx.stroke();
      } else if (obj.kind === "building") {
        drawBuilding(obj.data);
      } else if (obj.kind === "wall") {
        const tileType = obj.data as ZoneTileType;
        const color = TILE_COLORS[tileType] ?? "#555";
        const h = tileType === "FENCE" ? FENCE_H : WALL_H;
        // Contact shadow on the floor at the base of the block.
        ctx.beginPath();
        ctx.ellipse(cx, cy + TILE_H * 0.12, TILE_W * 0.42, TILE_H * 0.3, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.20)";
        ctx.fill();
        drawWallBlock(ctx, cx, cy, TILE_W, TILE_H, h, color);
      } else if (obj.kind === "prop") {
        // The Starter Isle lantern_shrine prop IS the Shrine of First
        // Light: the shrine entity draws it (dim/glowing by lit state),
        // so the static prop pass must not draw it a second time.
        const shrineHere = shrineInZone(state.zoneId);
        if (obj.data === "lantern_shrine" && shrineHere
            && shrineHere.x === obj.tx && shrineHere.y === obj.ty) {
          // drawn by the shrine entity
        } else {
        const def = PROP_DEFS[obj.data as string];
        const img = def && propImage(obj.data as string);
        if (def && img) {
          const dw = def.drawWidthTiles * TILE_W;
          const dh = dw * (img.naturalHeight / img.naturalWidth);
          // A lit lamp/fire lays an additive pool of amber on the road,
          // gently flickering (frozen under reduced motion). This makes
          // the lamp a guide at night instead of only a decoration.
          // Tracked lanterns (Lane B) override the authored glow: unlit
          // they cast no pool and stand dim; lit they burn with the
          // flame the player chose for the Ninth.
          const lanternView = propLanternView(
            state.zoneId, obj.data as string, obj.tx, obj.ty, lanterns);
          if (def.glow && (!lanternView || lanternView.lit)) {
            drawGlowPool(ctx, cx, cy,
              def.glow * TILE_W * (lanternView?.glowScale ?? 1),
              glowPulse(nowMs, obj.tx * 3.1 + obj.ty * 1.7, settings.reduceMotion),
              lanternView?.tint);
          }
          // Footprint contact shadow so the prop sits on the ground.
          drawPropGrounding(ctx, cx, cy, dw, TILE_H, zoom);
          if (lanternView && !lanternView.lit) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.drawImage(img, cx - def.anchorX * dw, cy - def.anchorY * dh, dw, dh);
            ctx.restore();
          } else {
            ctx.drawImage(img, cx - def.anchorX * dw, cy - def.anchorY * dh, dw, dh);
          }
        }
        }
      } else if (obj.kind === "pet") {
        const petDef = obj.data;
        const bob = MOTION_REDUCED ? 0 : Math.sin(nowMs / 250) * 4 * zoom;
        drawShadow(ctx, cx, cy + 2 * zoom, TILE_W * 0.2, TILE_H * 0.2);
        const petDrawn = drawPetCompanion(ctx, state.player.activePet || petDef.id || "", cx, cy, zoom, nowMs);
        if (!petDrawn) {
          ctx.font = `${Math.round(26 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(petDef.iconEmoji, cx, cy - 10 * zoom - bob);
        }

        const petSize = Math.max(9, Math.round(9.5 * zoom));
        ctx.font = `bold ${petSize}px sans-serif`;
        ctx.fillStyle = "#FF80AB";
        const petLabelY = placeLabelY(ctx, "🐾 Pet", cx, cy - TILE_H / 2 - 14 * zoom - bob, placedLabels, petSize);
        ctx.fillText("🐾 Pet", cx, petLabelY);
      } else if (obj.kind === "item") {
        const item = obj.data;
        const def = getItem(item.itemId);
        // Loot beam over the shadow, under the icon, so the drop sits inside
        // its own light. Rank is the highest of tier/rarity/affix rarity
        // (lootBeam.ts); Common draws nothing. Independent of the
        // groundItems label plugin — labels off must not hide a Mythic.
        const beam = lootBeamFor({
          tier: def.tier,
          rarity: item.rarity,
          affixRarity: item.affix?.rarity,
        });
        drawShadow(ctx, cx, cy + 2 * zoom, TILE_W * 0.25, TILE_H * 0.25);
        drawLootBeam(ctx, beam, cx, cy, {
          tileW: TILE_W, tileH: TILE_H, zoom, nowMs,
          tileX: item.tileX, tileY: item.tileY,
          reducedMotion: settings.reduceMotion || undefined,
        });
        const lootDrawn = drawGroundLoot(ctx, def, item, cx, cy, zoom, nowMs);
        if (!lootDrawn) {
          ctx.font = `${Math.round(28 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(def.iconEmoji, cx, cy - 6 * zoom);
        }
        if (item.qty > 1) {
          ctx.font = `bold ${Math.max(10, Math.round(11 * zoom))}px sans-serif`;
          ctx.fillStyle = "#FFD700";
          ctx.textAlign = "left";
          ctx.fillText(`${item.qty}`, cx - TILE_W / 4, cy + 2);
        }

        if (settings.plugins.groundItems) {
          const def = getItem(item.itemId);
          const itemSize = Math.max(10, Math.round(10 * zoom));
          ctx.font = `bold ${itemSize}px monospace`;
          // Label colour = beam colour, so floor/pack/log read the same.
          ctx.fillStyle = beam.color;
          ctx.textAlign = "center";
          const itemLabel = `${def.name}${item.qty > 1 ? ` x${item.qty}` : ""}`;
          const itemY = placeLabelY(ctx, itemLabel, cx, cy - 24 * zoom, placedLabels, itemSize);
          ctx.fillText(itemLabel, cx, itemY);
        }
      } else if (obj.kind === "entity") {
        const e = obj.data as WorldEntity;
        const isGoalTarget = activeTargetId === e.id || activeTargetId === e.type;

        // Draw pulsing beacon ring under goal target
        if (isGoalTarget) {
          const beaconPulse = 0.5 + Math.sin(nowMs / 200) * 0.4;
          drawDiamond(ctx, cx, cy, TILE_W + 8 * zoom, TILE_H + 4 * zoom, `rgba(255, 215, 0, ${beaconPulse * 0.35})`);
          drawDiamondStroke(ctx, cx, cy, TILE_W + 8 * zoom, TILE_H + 4 * zoom, "#FFD700", 2.5);
        }

        drawShadow(ctx, cx, cy + 2 * zoom, TILE_W * 0.3, TILE_H * 0.3);
        // Lantern Shrine: the existing lantern_shrine prop, dim and
        // cold while unlit, glowing once relit (shrines.ts). No new art.
        let shrineDrawn = false;
        if (e.type === "lantern_shrine") {
          const shrine = shrineInZone(state.zoneId);
          const lit = !!shrine && isShrineLit(player.sideways, shrine.id);
          const def = PROP_DEFS["lantern_shrine"];
          const img = propImage("lantern_shrine");
          if (def && img) {
            const dw = def.drawWidthTiles * TILE_W;
            const dh = dw * (img.naturalHeight / img.naturalWidth);
            // Light pillar: an unlit shrine advertises itself from
            // afar (faint, cold); a lit one burns warm and steady.
            const beamH = TILE_H * 3.2;
            const beam = ctx.createLinearGradient(cx, cy - beamH, cx, cy);
            beam.addColorStop(0, lit ? "rgba(255,213,79,0)" : "rgba(160,190,220,0)");
            beam.addColorStop(1, lit ? "rgba(255,213,79,0.35)" : "rgba(160,190,220,0.22)");
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(cx - TILE_W * 0.10, cy);
            ctx.lineTo(cx, cy - beamH);
            ctx.lineTo(cx + TILE_W * 0.10, cy);
            ctx.closePath();
            ctx.fill();
            if (lit) {
              drawLanternLight(ctx, cx, cy, TILE_W * SHRINE_RADIUS / 2,
                nowMs, e.tileX * 3.1 + e.tileY * 1.7, settings.reduceMotion);
            }
            ctx.save();
            if (!lit) ctx.globalAlpha = 0.45;
            ctx.drawImage(img, cx - def.anchorX * dw, cy - def.anchorY * dh, dw, dh);
            ctx.restore();
            shrineDrawn = true;
          }
        }
        let spriteDrawn=false;
        { const sid=ENTITY_PROP_SPRITES[e.type]; const def=sid?PROP_DEFS[sid]:undefined; const img=sid?propImage(sid):null;
          if(def&&img){ const dw=def.drawWidthTiles*TILE_W; const dh=dw*(img.naturalHeight/img.naturalWidth);
            const bob=MOTION_REDUCED?0:Math.sin(nowMs/420+e.tileX)*1.5*zoom;
            ctx.save(); if(e.depleted)ctx.globalAlpha=0.35;
            ctx.drawImage(img,cx-def.anchorX*dw,cy-def.anchorY*dh-bob,dw,dh); ctx.restore(); spriteDrawn=true; } }
        const drawn = spriteDrawn || shrineDrawn
          || drawNature(ctx, e.type, cx, cy, TILE_W, TILE_H, zoom, nowMs, !!e.depleted)
          || drawHumanoid(ctx, e.type, cx, cy, zoom, nowMs, { seed: e.tileX * 31 + e.tileY * 17 })
          || drawInteractiveFixture(ctx, e.type, cx, cy, TILE_W, TILE_H, zoom, nowMs)
          || drawMonster(ctx, e.type, cx, cy, TILE_W, TILE_H, zoom, nowMs, e);
        if (!drawn) {
          ctx.globalAlpha = e.depleted ? 0.3 : 1;
          ctx.font = `${Math.round(36 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(e.emoji, cx, cy - 12 * zoom);
          ctx.globalAlpha = 1;
        }

        // Subtle regrowth progress ring on depleted trees, rocks, and fishing spots
        if (e.isResource && e.depleted) {
          const prog = Math.min(1, Math.max(0, (e.depletedTicks ?? 0) / DEPLETION_RESPAWN_TICKS));
          const rx = cx;
          const ry = cy - 12 * zoom;
          const rad = Math.max(5.5, 7.5 * zoom);
          ctx.save();
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
          ctx.lineWidth = Math.max(2, 2.5 * zoom);
          ctx.stroke();

          if (prog > 0) {
            ctx.beginPath();
            ctx.arc(rx, ry, rad, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
            ctx.strokeStyle = prog >= 0.8 ? "#00FF80" : "#81C784";
            ctx.lineWidth = Math.max(2, 2.5 * zoom);
            ctx.lineCap = "round";
            ctx.stroke();
          }
          ctx.restore();
        }

        // Frozen ice overlay
        if (e.frozenTicks && e.frozenTicks > 0) {
          ctx.font = `${Math.round(30 * zoom)}px serif`;
          ctx.fillText("🧊", cx, cy - 12 * zoom);
        }

        // Floating Waypoint Arrow directly over goal target
        if (isGoalTarget) {
          const arrowBob = MOTION_REDUCED ? 0 : Math.sin(nowMs / 200) * 5 * zoom;
          ctx.font = `bold ${Math.max(12, Math.round(14 * zoom))}px sans-serif`;
          ctx.fillStyle = "#FFD700";
          ctx.textAlign = "center";
          const goalY = placeLabelY(ctx, "⬇️ GOAL", cx, cy - TILE_H / 2 - 32 * zoom - arrowBob, placedLabels, Math.max(12, Math.round(14 * zoom) + 2));
          ctx.fillText("⬇️ GOAL", cx, goalY);
        }

        // Name — NPCs and the named foes (the band elite, the summoned wisp).
        const isNamedFoe = e.type === "elite_brambleback" || e.type === "boss_hearth_wisp";
        if (e.isNpc || e.isInteractiveObject || isNamedFoe) {
          // Labels keep a readable size at every zoom, so names do not swamp
          // the scene, and long names get room before they are cut.
          const nameSize = Math.min(12, Math.max(10, Math.round(11.5 * zoom)));
          ctx.font = `bold ${nameSize}px sans-serif`;
          ctx.fillStyle = isGoalTarget ? "#FFD700"
            : e.type === "boss_hearth_wisp" ? "#FFE0A3"
            : isNamedFoe ? "#FFCC80" : "#FFF";
          ctx.textAlign = "center";
          const name = e.name.length > 26 ? e.name.substring(0, 24) + "…" : e.name;
          // A dark halo keeps names readable over grass, sand and lava.
          ctx.shadowColor = "rgba(0,0,0,0.9)";
          ctx.shadowBlur = settings.videoQuality === "low" || settings.videoQuality === "medium" ? 0 : Math.max(2, Math.round(3 * zoom));
          const nameY = placeLabelY(ctx, name, cx, cy - TILE_H / 2 - 12 * zoom, placedLabels, nameSize);
          ctx.strokeStyle = "rgba(5,10,8,0.92)"; ctx.lineWidth = 3; ctx.strokeText(name, cx, nameY);
          ctx.fillText(name, cx, nameY);

          //  Riddle Helper Highlight Overlay
          const activeRiddle = state.player.activeRiddle;
          if (settings.plugins.riddleHelper && activeRiddle && activeRiddle.currentStep && activeRiddle.currentStep.targetEntityId === e.id && activeRiddle.currentStep.targetZone === state.zoneId) {
            ctx.font = `bold ${Math.max(10, Math.round(10.5 * zoom))}px monospace`;
            ctx.fillStyle = "#00FF44";
            const clueY = placeLabelY(ctx, "⭐ CLUE TARGET ⭐", cx, cy - TILE_H / 2 - 26 * zoom, placedLabels, 11);
            ctx.fillText("⭐ CLUE TARGET ⭐", cx, clueY);
            drawDiamondStroke(ctx, cx, cy, TILE_W + 6, TILE_H + 3, "#00FF44", 2);
          }
        }

        // Combat level
        if (e.combatLevel > 0) {
          ctx.font = `bold ${Math.max(11, Math.round(12 * zoom))}px sans-serif`;
          ctx.fillStyle = getRelativeCombatLevelColor(e.combatLevel, state.player.combatLevel);
          ctx.textAlign = "center";
          // Named foes stack two text lines (name + level), so lift the
          // level higher to keep the two from overlapping.
          const yOffset = isNamedFoe ? 34 * zoom : e.isNpc || e.isInteractiveObject ? 24 * zoom : 14 * zoom;
          ctx.shadowColor = "rgba(0,0,0,0.9)";
          ctx.shadowBlur = settings.videoQuality === "low" || settings.videoQuality === "medium" ? 0 : Math.max(2, Math.round(3 * zoom));
          const lvText = `Lv.${e.combatLevel}`;
          const lvY = placeLabelY(ctx, lvText, cx, cy - TILE_H / 2 - yOffset, placedLabels, 12);
          ctx.fillText(lvText, cx, lvY);
          ctx.shadowBlur = 0;
        }

        // HP bar
        if (e.currentHp < e.maxHp && e.maxHp > 1) {
          const bw = TILE_W - 6, bh = Math.max(5, Math.round(6 * zoom)), by = cy - TILE_H / 2 - 5 * zoom;
          ctx.fillStyle = "#000";
          ctx.fillRect(cx - bw / 2, by, bw, bh);
          ctx.fillStyle = "#FF4444";
          ctx.fillRect(cx - bw / 2, by, bw * (e.currentHp / e.maxHp), bh);
        }
      } else if (obj.kind === "player") {
        drawShadow(ctx, cx, cy + 2 * zoom, TILE_W * 0.32, TILE_H * 0.32);
        // Faint ring so the hero is easy to find in a busy scene.
        drawDiamondStroke(ctx, cx, cy, TILE_W * 0.78, TILE_H * 0.78, "rgba(0, 229, 255, 0.35)", Math.max(1, 1.4 * zoom));
        const heroDrawn = drawHumanoid(ctx, "player", cx, cy, zoom, nowMs, {
          moving: state.path.length > 0,
          playerClass: state.player.class,
          appearance: state.player.appearance,
          weaponId: state.player.equipment?.WEAPON,
          shieldId: state.player.equipment?.SHIELD,
          headId: state.player.equipment?.HEAD,
          crestEmoji: state.player.emoji,
          seed: 3,
        });
        if (!heroDrawn) {
          ctx.font = `${Math.round(42 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(state.player.emoji || "🧙", cx, cy - 14 * zoom);
        }

        const heroNameSize = Math.min(14, Math.max(11, Math.round(13 * zoom)));
        ctx.font = `bold ${heroNameSize}px sans-serif`;
        ctx.fillStyle = "#BFE8DC";
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = settings.videoQuality === "low" || settings.videoQuality === "medium" ? 0 : Math.max(2, Math.round(3 * zoom));
        const heroNameY = placeLabelY(ctx, state.player.name, cx, cy - TILE_H / 2 - 14 * zoom, placedLabels, heroNameSize);
        ctx.strokeStyle = "rgba(5,10,8,0.92)"; ctx.lineWidth = 3; ctx.strokeText(state.player.name, cx, heroNameY);
        ctx.fillText(state.player.name, cx, heroNameY);
        ctx.shadowBlur = 0;

        if (state.player.hp < state.player.maxHp) {
          const bw = TILE_W - 6, bh = Math.max(4, Math.round(5 * zoom)), by = cy - TILE_H / 2 - 4 * zoom;
          ctx.fillStyle = "#000";
          ctx.fillRect(cx - bw / 2, by, bw, bh);
          ctx.fillStyle = "#00FF00";
          ctx.fillRect(cx - bw / 2, by, bw * (state.player.hp / state.player.maxHp), bh);
        }
      }
    }

    // === PASS 2.5: Lantern Oath darkness ===
    // Dark-area tiles dim by distance from the nearest light (carried
    // radius 4, placed radius 3; lantern.ts). Drawn over the world but
    // under markers/splats, so combat feedback stays readable.
    for (const area of DARK_AREAS) {
      if (area.zoneId !== state.zoneId) continue;
      for (let ty = area.y; ty < area.y + area.h; ty++) {
        for (let tx = area.x; tx < area.x + area.w; tx++) {
          const level = lightLevelAt(player.lantern, state.zoneId, player.tileX, player.tileY, tx, ty,
            shrineLightSource(player.sideways, state.zoneId));
          if (level >= 1) continue;
          // The hero is never hidden from the player, even doused in the dark.
          if (tx === player.tileX && ty === player.tileY) continue;
          const s = toScreen(tx, ty);
          if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;
          drawDiamond(ctx, s.x, s.y, TILE_W + 2, TILE_H + 1,
            `rgba(4, 6, 14, ${((1 - level) * 0.82).toFixed(3)})`);
        }
      }
    }
    // Gloom gates you can see (lit tile) read as dark violet thickets;
    // a revealed secret cache glints until claimed; placed lanterns
    // burn with a warm pool. All after the darkness so light sources
    // and what they reveal are never dimmed by their own shadow.
    for (const secret of LANTERN_SECRETS) {
      if (secret.zoneId !== state.zoneId) continue;
      const revealed = player.lantern?.revealed.includes(secret.id);
      if (!revealed) {
        for (const g of secret.gateTiles) {
          if (!isTileLit(player.lantern, state.zoneId, player.tileX, player.tileY, g.x, g.y,
            shrineLightSource(player.sideways, state.zoneId))) continue;
          const s = toScreen(g.x, g.y);
          drawDiamond(ctx, s.x, s.y, TILE_W * 0.92, TILE_H * 0.92, "rgba(58, 32, 96, 0.82)");
          drawDiamondStroke(ctx, s.x, s.y, TILE_W * 0.92, TILE_H * 0.92, "#C4B5FD", 1.75);
          ctx.font = `${Math.round(15 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🌑", s.x, s.y - 4 * zoom);
        }
      } else if (!player.lantern?.claimed.includes(secret.id)) {
        const s = toScreen(secret.x, secret.y);
        const pulse = 0.5 + Math.sin(nowMs / 300) * 0.3;
        drawDiamond(ctx, s.x, s.y, TILE_W * 0.8, TILE_H * 0.8, `rgba(255, 217, 138, ${(0.25 * pulse).toFixed(3)})`);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W * 0.8, TILE_H * 0.8, "#FFD98A", 1.5);
        ctx.font = `${Math.round(17 * zoom)}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✨", s.x, s.y - 6 * zoom);
      }
    }
    for (const placed of player.lantern?.placed ?? []) {
      if (placed.zoneId !== state.zoneId) continue;
      const s = toScreen(placed.x, placed.y);
      if (s.x < -TILE_W * 2 || s.x > W + TILE_W * 2 || s.y < -TILE_H * 3 || s.y > H + TILE_H * 2) continue;
      // Lane C flickering light; radius = PLACED_RADIUS tiles on screen
      // (iso tile step is TILE_W/2 horizontally).
      const flicker = drawLanternLight(ctx, s.x, s.y, TILE_W * PLACED_RADIUS / 2,
        nowMs, placed.x * 3.1 + placed.y * 1.7, settings.reduceMotion);
      ctx.globalAlpha = flicker;
      ctx.font = `${Math.round(20 * zoom)}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🏮", s.x, s.y - 8 * zoom);
      ctx.globalAlpha = 1;
    }
    // Carried lantern glow on the hero in dark areas (the indoor torch
    // pool in PASS 4 covers non-dark interiors).
    if (player.lantern?.taught && player.lantern.lit
        && darkAreaAt(state.zoneId, player.tileX, player.tileY)) {
      const ps = toScreen(player.tileX, player.tileY);
      const flicker = drawLanternLight(ctx, ps.x, ps.y, TILE_W * CARRIED_RADIUS / 2,
        nowMs, player.tileX * 3.1 + player.tileY * 1.7, settings.reduceMotion);
      ctx.globalAlpha = flicker;
      ctx.font = `${Math.round(15 * zoom)}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🏮", ps.x + TILE_W * 0.32, ps.y - TILE_H * 0.55);
      ctx.globalAlpha = 1;
    }
    // Lane C relight reveal: 900ms ring + sparkles from the recorded
    // relight/place/kindle moment (engine.markLanternReveal).
    if (state.lanternReveal && state.lanternReveal.zoneId === state.zoneId) {
      const progress = lanternRevealProgress(state.lanternReveal.startedMs, nowMs);
      if (progress > 0 && progress < 1) {
        const rs = toScreen(state.lanternReveal.x, state.lanternReveal.y);
        drawRevealSparkle(ctx, rs.x, rs.y, TILE_W * 1.6, progress,
          state.lanternReveal.x * 3.1 + state.lanternReveal.y * 1.7,
          settings.videoQuality, settings.reduceMotion);
      }
    }

    // === PASS 2.6: Step Sideways — shadow stones, gloom secret, tint ===
    // Stones draw in BOTH layers (faint in the waking world, so the
    // barrier is never an invisible wall; bright violet in the Gloom,
    // where they bear weight). The secret glints only in the Gloom.
    {
      const inGloom = !!player.sideways?.inGloom;
      for (const secret of GLOOM_SECRETS) {
        if (secret.zoneId !== state.zoneId) continue;
        for (const stone of secret.stones) {
          if (!isTileLit(player.lantern, state.zoneId, player.tileX, player.tileY, stone.x, stone.y)) continue;
          const sp = toScreen(stone.x, stone.y);
          if (sp.x < -TILE_W || sp.x > W + TILE_W || sp.y < -TILE_H * 2 || sp.y > H + TILE_H * 2) continue;
          drawDiamond(ctx, sp.x, sp.y, TILE_W * 0.92, TILE_H * 0.92,
            inGloom ? "rgba(88, 52, 150, 0.85)" : "rgba(52, 38, 84, 0.55)");
          drawDiamondStroke(ctx, sp.x, sp.y, TILE_W * 0.92, TILE_H * 0.92,
            inGloom ? "#B388FF" : "rgba(155, 107, 214, 0.6)", inGloom ? 2 : 1);
          ctx.font = `${Math.round(14 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.globalAlpha = inGloom ? 1 : 0.65;
          ctx.fillText("◆", sp.x, sp.y - 4 * zoom);
          ctx.globalAlpha = 1;
        }
        if (inGloom && !player.sideways?.gloomSecretsClaimed.includes(secret.id)) {
          const sp = toScreen(secret.x, secret.y);
          const pulse = settings.reduceMotion ? 0.7 : 0.5 + Math.sin(nowMs / 300) * 0.3;
          drawDiamond(ctx, sp.x, sp.y, TILE_W * 0.8, TILE_H * 0.8, `rgba(179, 136, 255, ${(0.3 * pulse).toFixed(3)})`);
          drawDiamondStroke(ctx, sp.x, sp.y, TILE_W * 0.8, TILE_H * 0.8, "#CE93D8", 1.5);
          ctx.font = `${Math.round(17 * zoom)}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🌑", sp.x, sp.y - 6 * zoom);
        }
      }
      if (inGloom) {
        // Drained palette: multiply toward grey-violet, then a violet
        // wash and vignette. No new art; the ground cache is untouched
        // (this is a per-frame overlay, cheap on phone GPUs).
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = "rgba(196, 188, 228, 0.34)";
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(52, 34, 96, 0.10)";
        ctx.fillRect(0, 0, W, H);
        const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72);
        vg.addColorStop(0, "rgba(16, 8, 36, 0)");
        vg.addColorStop(1, "rgba(16, 8, 36, 0.30)");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        // Telegraphs redrawn AFTER the tint, at full strength: a red
        // tile in the Gloom reads exactly as it does in the waking
        // world (pattern + icon + countdown, never colour-only).
        if (state.dangerTiles) {
          for (const d of state.dangerTiles) {
            const sp = toScreen(d.x, d.y);
            const cue = telegraphCue(d.label ?? "", d.explodeTick - state.tick, d.windupTicks ?? 3);
            drawDiamond(ctx, sp.x, sp.y, TILE_W, TILE_H, `rgba(${cue.rgb}, 0.42)`);
            drawTelegraphPattern(ctx, sp.x, sp.y, TILE_W, TILE_H, cue.pattern, cue.stroke, zoom);
            drawDiamondStroke(ctx, sp.x, sp.y, TILE_W + 2, TILE_H + 2, cue.stroke, cue.urgent ? 3 : 2);
            if (cue.urgent) drawDiamondStroke(ctx, sp.x, sp.y, TILE_W - 5, TILE_H - 3, "#FFF", 1.6);
            const text = `${cue.icon} ${cue.countdown}`;
            const fontPx = Math.max(cue.urgent ? 14 : 12, Math.round((cue.urgent ? 13 : 11) * zoom));
            ctx.font = `bold ${fontPx}px monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const tw = ctx.measureText(text).width;
            ctx.fillStyle = "rgba(0,0,0,0.82)";
            ctx.fillRect(sp.x - tw / 2 - 4, sp.y - fontPx * 0.62, tw + 8, fontPx * 1.24);
            ctx.strokeStyle = cue.stroke;
            ctx.lineWidth = 1;
            ctx.strokeRect(sp.x - tw / 2 - 4, sp.y - fontPx * 0.62, tw + 8, fontPx * 1.24);
            ctx.fillStyle = "#FFF";
            ctx.fillText(text, sp.x, sp.y + 1);
          }
        }
      }
    }
    // Wisp Notes (drawn after the Gloom tint, so a wisp light is
    // never dimmed by the layer it waits in): authored Keeper lights near secrets/bosses/shrines/
    // gloom gates (wisps.ts). Drawn after the darkness pass — a wisp is
    // a light, so the dark never hides it; unread wisps burn brighter.
    for (const wisp of wispsInZone(state.zoneId)) {
      const s = toScreen(wisp.x, wisp.y);
      if (s.x < -TILE_W || s.x > W + TILE_W || s.y < -TILE_H * 2 || s.y > H + TILE_H * 2) continue;
      drawWispNote(ctx, s.x, s.y - TILE_H * 0.45, Math.max(5, 9 * zoom), nowMs,
        wisp.x * 3.7 + wisp.y * 1.3, {
          read: (player.sideways?.wispsRead ?? []).includes(wisp.id),
          trickster: wisp.kind === "trickster",
          tutorial: wisp.tutorial === true,
          reducedMotion: settings.reduceMotion,
        });
    }

    // === PASS 3: Overlays ===
    if (settings.plugins.trueTile) {
      const ps = toScreen(state.player.tileX, state.player.tileY);
      drawDiamondStroke(ctx, ps.x, ps.y, TILE_W, TILE_H, "#00E5FF", 2);
      drawDiamond(ctx, ps.x, ps.y, TILE_W - 4, TILE_H - 2, "rgba(0, 229, 255, 0.08)");
    }

    // Path indicators
    for (let i = 0; i < state.path.length; i++) {
      const p = state.path[i];
      const s = toScreen(p.x, p.y);
      ctx.fillStyle = i === 0 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)";
      drawDiamond(ctx, s.x, s.y, TILE_W - 8, TILE_H - 4, ctx.fillStyle);
    }

    // Combat target
    if (state.combatTargetId) {
      const t = state.entities.find(e => e.id === state.combatTargetId);
      if (t && !t.isDead) {
        const s = toScreen(t.tileX, t.tileY);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W, TILE_H, "#FF4444", 2);
      }
    }
    // Skilling target
    if (state.skillingTargetId) {
      const t = state.entities.find(e => e.id === state.skillingTargetId);
      if (t) {
        const s = toScreen(t.tileX, t.tileY);
        drawDiamondStroke(ctx, s.x, s.y, TILE_W, TILE_H, "#4CAF50", 2);
      }
    }

    // Hit markers and dynamic combat impact visual effects
    const now = nowMs;
    for (const h of state.hitMarkers) {
      const s = toScreen(h.tileX, h.tileY);
      const age = now - h.timestamp;
      const alpha = Math.max(0, 1 - age / 2000);
      const yOff = MOTION_REDUCED ? 0 : (age / 2000) * 28 * zoom;

      // Combat impact sparks & shockwaves in the first 450ms
      if (!MOTION_REDUCED && age < 450) {
        const impactFrac = age / 450;
        ctx.save();
        if (h.isSpec) {
          // Golden lightning burst & shockwave ring
          const ringRad = impactFrac * 24 * zoom + 4 * zoom;
          const ringAlpha = 1 - impactFrac;
          ctx.strokeStyle = `rgba(255, 215, 0, ${ringAlpha.toFixed(2)})`;
          ctx.lineWidth = Math.max(1, 2.5 * zoom);
          ctx.beginPath();
          ctx.arc(s.x, s.y - TILE_H / 2, ringRad, 0, Math.PI * 2);
          ctx.stroke();
          // Scale secondary lightning detail with the user's graphics setting.
          // The primary ring remains visible at every quality level.
          const sparkCount = settings.videoQuality === "low" ? 2
            : settings.videoQuality === "medium" ? 4 : 6;
          for (let sp = 0; sp < sparkCount; sp++) {
            const ang = (sp / sparkCount) * Math.PI * 2;
            const dist = impactFrac * 22 * zoom;
            ctx.strokeStyle = `rgba(255, 245, 157, ${ringAlpha.toFixed(2)})`;
            ctx.lineWidth = Math.max(1, 1.5 * zoom);
            ctx.beginPath();
            ctx.moveTo(s.x, s.y - TILE_H / 2);
            ctx.lineTo(s.x + Math.cos(ang) * dist, s.y - TILE_H / 2 + Math.sin(ang) * dist);
            ctx.stroke();
          }
        } else if (h.isHeal) {
          // Rising green cross and soft ring
          const healY = s.y - TILE_H / 2 - impactFrac * 16 * zoom;
          const healAlpha = 1 - impactFrac;
          ctx.fillStyle = `rgba(0, 230, 118, ${healAlpha.toFixed(2)})`;
          ctx.fillRect(s.x - 2 * zoom, healY - 6 * zoom, 4 * zoom, 12 * zoom);
          ctx.fillRect(s.x - 6 * zoom, healY - 2 * zoom, 12 * zoom, 4 * zoom);
        } else if (h.damage > 0) {
          // Sharp metallic slash arc
          const slashAlpha = 1 - impactFrac;
          ctx.strokeStyle = `rgba(255, 255, 255, ${slashAlpha.toFixed(2)})`;
          ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
          ctx.beginPath();
          ctx.arc(s.x, s.y - TILE_H / 2, 14 * zoom, -Math.PI * 0.75 + impactFrac * 0.5, Math.PI * 0.25 + impactFrac * 0.5);
          ctx.stroke();
        } else {
          // Deflection ricochet ring for 0 damage / miss
          const missRad = impactFrac * 14 * zoom + 3 * zoom;
          ctx.strokeStyle = `rgba(144, 164, 174, ${(1 - impactFrac).toFixed(2)})`;
          ctx.lineWidth = Math.max(1, 1.2 * zoom);
          ctx.beginPath();
          ctx.arc(s.x, s.y - TILE_H / 2, missRad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Word splats (MISS/DODGED) and signed heals; dark outline so red
      // numbers survive on red telegraphs and green heals on grass. Minimum
      // size keeps splats legible at phone zoom-out.
      const splatText = h.label ?? (h.isHeal ? `+${h.damage}` : h.isSpec ? `⚡${h.damage}` : `${h.damage}`);
      const splatPx = Math.max(h.label ? 13 : 15, Math.round((h.isSpec ? 22 : h.label ? 14 : 18) * zoom));
      ctx.font = `bold ${splatPx}px sans-serif`;
      ctx.textAlign = "center";
      const splatX = s.x + (h.offsetX ?? 0) * zoom;
      const splatY = s.y - TILE_H / 2 - yOff + (h.offsetY ?? 0) * zoom;
      ctx.lineWidth = Math.max(3, splatPx * 0.22);
      ctx.strokeStyle = `rgba(0,0,0,${(0.85 * alpha).toFixed(2)})`;
      ctx.strokeText(splatText, splatX, splatY);
      ctx.fillStyle = h.label === "DODGED" ? `rgba(105,240,174,${alpha})`
        : h.label ? `rgba(176,190,197,${alpha})`
        : h.isHeal ? `rgba(0,255,0,${alpha})`
        : h.isSpec ? `rgba(255, 215, 0, ${alpha})`
        : `rgba(255,${h.damage === 0 ? 100 : 0},${h.damage === 0 ? 255 : 0},${alpha})`;
      ctx.fillText(splatText, splatX, splatY);
    }

    // Floating XP Drops (diff player skills cleanly without altering addXp signature)
    if (!prevSkillsXpRef.current) {
      const init: Record<string, number> = {};
      for (const [k, v] of Object.entries(state.player.skills)) init[k] = v.xp;
      prevSkillsXpRef.current = init;
    } else {
      const prev = prevSkillsXpRef.current;
      for (const [sk, v] of Object.entries(state.player.skills)) {
        const oldXp = prev[sk];
        if (oldXp !== undefined && v.xp > oldXp + 0.05) {
          const gained = Math.round(v.xp - oldXp);
          const def = SKILLS.find(s => s.id === sk) ?? NEW_SKILLS.find(s => s.id === sk);
          const emoji = def?.iconEmoji ?? "✨";
          const label = def?.name ?? sk;
          xpDropsRef.current.push({
            id: nextDropIdRef.current++,
            text: `+${gained} ${emoji} ${label}`,
            createdAt: now,
          });
          if (xpDropsRef.current.length > 6) {
            xpDropsRef.current.splice(0, xpDropsRef.current.length - 6);
          }
        }
        prev[sk] = v.xp;
      }
    }
    xpDropsRef.current = xpDropsRef.current.filter(d => now - d.createdAt < 1850);
    if (xpDropsRef.current.length > 0) {
      const hs = toScreen(state.player.tileX, state.player.tileY);
      const dropFont = Math.max(11, Math.round(11 * Math.min(1.4, zoom * 0.72)));
      ctx.font = `bold ${dropFont}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      xpDropsRef.current.forEach((drop, idx) => {
        const age = now - drop.createdAt;
        const alpha = Math.max(0, Math.min(1, 1 - Math.max(0, age - 950) / 900));
        const floatY = MOTION_REDUCED ? 0 : (age / 1850) * 30;
        const dy = hs.y - TILE_H * 1.15 - idx * (dropFont + 6) - floatY;
        const tw = ctx.measureText(drop.text).width;
        ctx.fillStyle = `rgba(14, 18, 12, ${(0.82 * alpha).toFixed(2)})`;
        ctx.fillRect(hs.x - tw / 2 - 6, dy - dropFont * 0.65, tw + 12, dropFont * 1.3);
        ctx.strokeStyle = `rgba(0, 230, 118, ${(0.65 * alpha).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(hs.x - tw / 2 - 6, dy - dropFont * 0.65, tw + 12, dropFont * 1.3);
        ctx.fillStyle = `rgba(165, 255, 190, ${alpha.toFixed(2)})`;
        ctx.fillText(drop.text, hs.x, dy);
      });
    }

    // Active Hero Overhead Emote Bubble
    if (state.activeEmote && state.activeEmote.untilMs > now) {
      const hs = toScreen(state.player.tileX, state.player.tileY);
      const msg = `${state.activeEmote.emoji} ${state.activeEmote.label}!`;
      const emoteFont = Math.max(11, Math.round(11 * Math.min(1.35, zoom * 0.7)));
      ctx.font = `bold ${emoteFont}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw = ctx.measureText(msg).width;
      const by = hs.y - TILE_H * 0.9 - 22 * zoom;
      ctx.fillStyle = "rgba(25, 18, 10, 0.92)";
      ctx.fillRect(hs.x - tw / 2 - 8, by - emoteFont * 0.72, tw + 16, emoteFont * 1.44);
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hs.x - tw / 2 - 8, by - emoteFont * 0.72, tw + 16, emoteFont * 1.44);
      ctx.fillStyle = "#FFF8E1";
      ctx.fillText(msg, hs.x, by);
    }

    // === PASS 4: Day-Night Gradient Lighting Overlay ===
    // Vertical gradient instead of the old flat wash: dusk/dawn glow sits
    // low, night deepens toward the screen edges, daytime sun falls from
    // above. Same phase boundaries/labels/peak alphas (canvasFx.ts), and
    // the gradient object is cached per size+phase, not rebuilt per frame.
    const timeLabel = atm.label;
    const labelColor = atm.labelColor;
    drawAtmosphere(ctx, W, H, atm);

    // Ambient magical dust motes & fireflies over outdoor zones.
    if (!MOTION_REDUCED && OUTDOOR_ZONES.has(state.zoneId)) {
      const t = nowMs / 1000;
      const isNight = cycleTick >= 150 && cycleTick < 240;
      const count = isNight ? 18 : 12;
      for (let i = 0; i < count; i++) {
        const fx = W * ((Math.sin(t * 0.18 + i * 2.1) + 1) / 2);
        const fy = H * ((Math.cos(t * 0.14 + i * 1.8) + 1) / 2);
        const a = (0.2 + 0.4 * ((Math.sin(t * 1.4 + i) + 1) / 2));
        ctx.beginPath();
        ctx.arc(fx, fy, (isNight ? 1.8 : 1.4) * zoom, 0, Math.PI * 2);
        ctx.fillStyle = isNight ? `rgba(255, 232, 140, ${a.toFixed(2)})` : `rgba(255, 255, 200, ${(a * 0.7).toFixed(2)})`;
        ctx.fill();
      }
    }

    // Torch light pool around the hero in caves and crypts, where the floor
    // used to sit in flat darkness.
    if (!OUTDOOR_ZONES.has(state.zoneId)) {
      const ps = toScreen(player.tileX, player.tileY);
      const torch = glowPulse(nowMs, 4.2, settings.reduceMotion);
      const pool = ctx.createRadialGradient(ps.x, ps.y, 0, ps.x, ps.y, TILE_W * 2.2 * (0.94 + torch * 0.08));
      pool.addColorStop(0, `rgba(255, 214, 140, ${(0.13 * torch).toFixed(3)})`);
      pool.addColorStop(1, "rgba(255, 214, 140, 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, W, H);
    }

    // Soft vignette: clear through the middle, feathered corners, a touch
    // stronger at night. Cached gradient (canvasFx.ts).
    drawVignette(ctx, W, H, atm.nightFactor);

    // Step Sideways wash: violet-teal flood as the hero steps into or
    // out of the Gloom (engine.markSidewaysTransition, lane A calls
    // it). Under the boss bar/HUD so telegraphs stay readable;
    // reduced motion holds a still soft wash (canvasFx).
    if (state.sidewaysTransition) {
      const progress = sidewaysTransitionProgress(state.sidewaysTransition.startedMs, nowMs);
      if (progress > 0 && progress < 1) {
        drawSidewaysTransition(ctx, W, H, progress, state.sidewaysTransition.direction,
          nowMs, settings.videoQuality, settings.reduceMotion);
      }
    }

    // === PASS 5: Epic Boss Health Bar Overlay ===
    // B2: targeted boss wins, else nearest damaged/nearby boss — never
    // merely the first boss in entity order (multi-boss zones showed a
    // stale/wrong bar, poise included). No bar in a safe plaza: show
    // only when targeted, damaged, or within 6 tiles.
    const activeBoss = selectBossBarTarget(state.entities, state.combatTargetId, player.tileX, player.tileY);
    if (activeBoss) {
      const barW = Math.min(H <= 420 ? 280 : 320, W * (H <= 420 ? 0.44 : 0.6));
      const barH = H <= 420 ? 10 : 14;
      const barX = (W - barW) / 2;
      // Low on the screen (at the top it covered the objective banner)
      // but clear of the HUD belt + Rally chip: at H-122 in landscape
      // they covered the poise bar/text (B2). Panel height includes
      // the poise bar AND its label, which used to sit outside it.
      const barY = H - (H <= 420 ? 196 : 214);

      ctx.fillStyle = "rgba(20, 14, 10, 0.95)";
      ctx.fillRect(barX - 6, barY - 16, barW + 12, barH + 44);
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX - 6, barY - 16, barW + 12, barH + 44);

      ctx.font = "bold 11px Georgia, serif";
      ctx.fillStyle = "#ECE0C8";
      ctx.textAlign = "center";
      ctx.fillText(`${activeBoss.name} (Lv.${activeBoss.combatLevel})`, W / 2, barY - 4);

      // HP bar background
      ctx.fillStyle = "#220000";
      ctx.fillRect(barX, barY, barW, barH);
      // HP bar fill
      const hpPct = Math.max(0, activeBoss.currentHp / activeBoss.maxHp);
      const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      hpGrad.addColorStop(0, "#B03030");
      hpGrad.addColorStop(1, "#D64545");
      ctx.fillStyle = hpGrad;
      ctx.fillRect(barX, barY, barW * hpPct, barH);

      // Half-health tick: phase changes (Snagtooth's cross, enrages) trigger
      // there, so mark it with a notch + label, not colour alone.
      ctx.fillStyle = "#FFF";
      ctx.fillRect(barX + barW / 2 - 1, barY - 2, 2, barH + 4);
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.fillStyle = "#FFF";
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.lineWidth = 3;
      const bossHpText = `${Math.max(0, Math.round(activeBoss.currentHp))} / ${activeBoss.maxHp} HP`;
      ctx.strokeText(bossHpText, W / 2, barY + 11);
      ctx.fillText(bossHpText, W / 2, barY + 11);
      // Poise bar (Kindled): labelled, not colour-alone.
      const poiseMax = activeBoss.poiseMax ?? Math.max(12, Math.min(120, Math.round(activeBoss.maxHp * 0.35)));
      const poise = Math.min(poiseMax, activeBoss.poise ?? 0);
      ctx.fillStyle = "#1A1206"; ctx.fillRect(barX, barY + barH + 3, barW, 9);
      ctx.fillStyle = "#FFC107"; ctx.fillRect(barX, barY + barH + 3, barW * (poise / poiseMax), 9);
      ctx.font = "bold 10px system-ui, sans-serif"; ctx.fillStyle = "#FFE082";
      ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = 3;
      const poiseText = (activeBoss.poiseBreaks ?? 0) >= 3 ? "Poise: Unbreakable" : `Poise ${Math.round(poise)}/${poiseMax}`;
      ctx.strokeText(poiseText, W / 2, barY + barH + 23);
      ctx.fillText(poiseText, W / 2, barY + barH + 23);
    }

    // Time of Day indicator
    ctx.fillStyle = "rgba(18, 13, 10, 0.85)";
    ctx.fillRect(10, 10, 68, 18);
    ctx.strokeStyle = "#4a3a2a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, 68, 18);
    
    ctx.font = "bold 9px monospace";
    ctx.fillStyle = labelColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(timeLabel, 44, 19);
  }, [state, settings, TILE_W, TILE_H, WALL_H, FENCE_H, zoom, activeTargetId]);

  // Animation loop. The same loop records frame time so the frame rate can be
  // measured on a real screen instead of guessed. Add ?perf=1 to see it.
  useEffect(() => {
    let raf: number;
    let last = performance.now();
    const N = 120;
    const buf = new Float32Array(N);
    let filled = 0;
    let cursor = 0;
    let seen = 0;
    const showPerf = typeof window !== "undefined" && /(^|[?&])perf=1/.test(window.location.search);
    // Battery saver draws 30 times a second instead of 60. The map is mostly
    // still, so the eye barely sees the change and the phone stays cooler.
    const frameGap = settings.batterySaver ? 34 : 16; // 30fps saver, else 60fps cap (mobile.ts shouldDrawFrame equivalent)
    let nextDraw = 0;
    let lastDraw = 0;
    const loop = () => {
      // A hidden app (Android freeze, background tab) needs no drawing. Skip
      // the frame so the phone saves battery and heat.
      if (typeof document !== "undefined" && document.hidden) {
        raf = requestAnimationFrame(loop);
        return;
      }
      if (frameGap) {
        const gate = performance.now();
        if (gate < nextDraw) {
          raf = requestAnimationFrame(loop);
          return;
        }
        nextDraw = gate + frameGap;
      }
      const now = performance.now();
      // 60fps cap: 90/120Hz phones otherwise redraw the whole scene at
      // double rate for a 600ms-tick game (battery + thermals, no gain).
      if (!shouldDrawFrame(lastDraw, now)) { raf = requestAnimationFrame(loop); return; }
      lastDraw = now;
      const dt = now - last;
      last = now;
      if (dt > 0 && dt < 2000) {
        buf[cursor] = dt;
        cursor = (cursor + 1) % N;
        if (filled < N) filled++;
      }
      seen++;
      if (filled === N && seen % 30 === 0) {
        // Sort a copy only every 30 frames, not every frame.
        const sorted = Array.from(buf).sort((a, b) => a - b);
        let sum = 0;
        for (let i = 0; i < N; i++) sum += buf[i];
        const avg = sum / N;
        const stats = {
          fps: Math.round(1000 / avg),
          avgMs: Math.round(avg * 100) / 100,
          p95Ms: Math.round(sorted[Math.floor(N * 0.95)] * 100) / 100,
          worstMs: Math.round(sorted[N - 1] * 100) / 100,
          at: Math.round(now),
          frames: seen,
        };
        (window as any).__eldmerePerf = stats;
        // Dynamic resolution: sustained slow frames shrink the backing
        // store (floor 0.6x); comfortable frames recover it. Resize
        // effect reads renderScaleRef, so just re-run it via event.
        const nextScale = adaptiveRenderScale(avg, renderScaleRef.current);
        if (nextScale !== renderScaleRef.current) {
          renderScaleRef.current = nextScale;
          window.dispatchEvent(new Event("resize"));
        }
        if (perfRef.current) perfRef.current.textContent = `${stats.fps} fps · ${stats.avgMs} ms · p95 ${stats.p95Ms}`;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw, settings.batterySaver]);

  // Resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Phones have 2-3x pixel density. Draw at up to 2x so the map is sharp
    // without the cost of a 3x buffer, and keep all drawing in CSS pixels.
    const resize = () => {
      // Display quality now controls the pixel cap: low is fast on a phone.
      const dpr = dprForQuality(settings.videoQuality, window.devicePixelRatio || 1) * renderScaleRef.current;
      const w = Math.round((canvas.clientWidth || 1) * dpr);
      const h = Math.round((canvas.clientHeight || 1) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext("2d");
      if (c) c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", resize);
    };
  }, [settings.videoQuality]);

  const screenToTile = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const camX = (state.player.tileX - state.player.tileY) * TILE_W / 2 + camOffsetRef.current.x;
    const camY = (state.player.tileX + state.player.tileY) * TILE_H / 2 + camOffsetRef.current.y;
    const a = (sx - w / 2 + camX) / (TILE_W / 2);
    const b = (sy - h / 2 + camY) / (TILE_H / 2);
    return { sx, sy, w, h, tx: Math.round((a + b) / 2), ty: Math.round((b - a) / 2) };
  }, [state.player.tileX, state.player.tileY, TILE_W, TILE_H]);

  const openTileMenuAt = useCallback((clientX: number, clientY: number) => {
    const hit = screenToTile(clientX, clientY);
    if (!hit) return;
    const { sx, sy, w, h, tx, ty } = hit;
    if (tx < 0 || ty < 0 || tx >= state.zone.width || ty >= state.zone.height) return;
    const litHere = isTileLit(state.player.lantern, state.zoneId, state.player.tileX, state.player.tileY, tx, ty,
      shrineLightSource(state.player.sideways, state.zoneId));
    // B5: a lantern shrine stays reachable in the Gloom — resting at a
    // lit shrine is the printed way to step out of it.
    const entities = litHere ? state.entities.filter(en => !en.isDead && en.tileX === tx && en.tileY === ty
      && (!state.player.sideways?.inGloom || en.isCombatNpc || en.type === "lantern_shrine")) : [];
    const items = litHere ? state.groundItems.filter(g => g.tileX === tx && g.tileY === ty) : [];
    // A wisp is a light: readable in the menu even in unlit darkness.
    setTileMenu({ sx, sy, w, h, tx, ty, entities, items, wisp: wispAt(state.zoneId, tx, ty) });
  }, [screenToTile, state.zone.width, state.zone.height, state.entities, state.groundItems, state.player.lantern, state.player.sideways, state.zoneId, state.player.tileX, state.player.tileY]);

  // Read a wisp now if in reach, else walk to it and open on arrival.
  const openWisp = useCallback((wisp: WispNote) => {
    const dist = Math.max(
      Math.abs(wisp.x - state.player.tileX), Math.abs(wisp.y - state.player.tileY));
    if (dist <= WISP_READ_RADIUS) {
      pendingWispRef.current = null;
      let result: { note: WispNote; firstRead: boolean; healed: number } | null = null;
      setState(s => { result = readWispNote(s, wisp.id); });
      forceUpdate();
      if (result) {
        wispCardTileRef.current = { x: state.player.tileX, y: state.player.tileY };
        setWispCard(result);
      }
      return;
    }
    pendingWispRef.current = wisp.id;
    setState(s => {
      s.combatTargetId = null; s.skillingTargetId = null;
      s.path = findPath(s, s.player.tileX, s.player.tileY, wisp.x, wisp.y);
      addChat(s, "🕯️ You drift toward the wisp light to read it.", "#B39DDB");
    });
    forceUpdate();
  }, [state.player.tileX, state.player.tileY, setState, forceUpdate]);

  // Arrival: a pending wisp opens its card once the hero is in reach.
  useEffect(() => {
    const pendingId = pendingWispRef.current;
    if (!pendingId || wispCard) return;
    const wisp = wispsInZone(state.zoneId).find(w => w.id === pendingId);
    if (!wisp) { pendingWispRef.current = null; return; }
    const dist = Math.max(
      Math.abs(wisp.x - state.player.tileX), Math.abs(wisp.y - state.player.tileY));
    if (dist <= WISP_READ_RADIUS) {
      // Never auto-open in combat (research lane 3): the wisp waits.
      if (state.combatTargetId) {
        pendingWispRef.current = null;
        setState(s => addChat(s, "🕯️ The wisp waits until the fight is done. Tap it again to read.", "#B39DDB"));
        forceUpdate();
        return;
      }
      openWisp(wisp);
    }
  }, [state.zoneId, state.player.tileX, state.player.tileY, state.combatTargetId, wispCard, openWisp, setState, forceUpdate]);

  // Dismiss on move: walking away closes the reading card.
  useEffect(() => {
    if (!wispCard || !wispCardTileRef.current) return;
    if (state.player.tileX !== wispCardTileRef.current.x
        || state.player.tileY !== wispCardTileRef.current.y) {
      setWispCard(null);
    }
  }, [state.player.tileX, state.player.tileY, wispCard]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const hit = screenToTile(e.clientX, e.clientY);
    if (!hit) return;
    const { tx, ty } = hit;

    // Centre-tap prioritises the tutorial objective: tapping the hero's
    // own tile (where the Guide, a rat or the bank booth also stand)
    // used to re-open Guide dialogue or start a fight instead of
    // heading for the marked goal. A deliberate tap on a distant
    // entity still does what it says.
    const objective = tutorialObjectiveTarget(state);
    const centreTap = Math.max(
      Math.abs(tx - state.player.tileX), Math.abs(ty - state.player.tileY)) <= 1;
    if (objective && centreTap) {
      onEntityClick(tutorialObjectiveActTarget(state) ?? objective);
      return;
    }

    // A tapped wisp reads (or walks the hero over) — checked before
    // entities, since a creature may wander onto the wisp's tile.
    const clickedWisp = wispAt(state.zoneId, tx, ty);
    if (clickedWisp) { openWisp(clickedWisp); return; }

    const clickedEntity = state.entities.find(en => !en.isDead && en.tileX === tx && en.tileY === ty);
    if (clickedEntity) {
      // Something stands in unlit darkness there: name the problem
      // instead of starting a blind fight or conversation.
      if (clickedEntity.type !== "lantern_shrine"
          && !isTileLit(state.player.lantern, state.zoneId, state.player.tileX, state.player.tileY, tx, ty,
            shrineLightSource(state.player.sideways, state.zoneId))) {
        setState(s => { addChat(s, "🌑 Too dark to make out what stands there. Bring your lantern light closer, or place a lantern.", "#CE93D8"); });
        forceUpdate();
        return;
      }
      if (state.player.sideways?.inGloom && !clickedEntity.isCombatNpc
          && clickedEntity.type !== "lantern_shrine") {
        setState(s => { addChat(s, "🌑 They are only a shadow here. Step back to talk, trade or gather.", "#CE93D8"); });
        forceUpdate();
        return;
      }
      onEntityClick(clickedEntity); return;
    }

    const clickedItem = state.groundItems.find(g => g.tileX === tx && g.tileY === ty);
    if (clickedItem && isTileLit(state.player.lantern, state.zoneId, state.player.tileX, state.player.tileY, tx, ty,
      shrineLightSource(state.player.sideways, state.zoneId))) {
      onGroundItemClick(clickedItem); return;
    }

    if (tx >= 0 && ty >= 0 && tx < state.zone.width && ty < state.zone.height) {
      setState(s => { s.combatTargetId = null; s.skillingTargetId = null; s.path = findPath(s, s.player.tileX, s.player.tileY, tx, ty); });
      forceUpdate();
    }
  }, [screenToTile, state, setState, forceUpdate, onEntityClick, onGroundItemClick, openWisp]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    cancelLongPress();
    if (tileMenu) setTileMenu(null);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      suppressClickRef.current = false;
      const cx = e.clientX;
      const cy = e.clientY;
      dragOriginRef.current = {
        x: cx,
        y: cy,
        camX: camOffsetRef.current.x,
        camY: camOffsetRef.current.y,
      };
      if (e.button === 0 || e.pointerType !== "mouse") {
        longPressTimerRef.current = window.setTimeout(() => {
          longPressTimerRef.current = null;
          suppressClickRef.current = true;
          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25);
          openTileMenuAt(cx, cy);
        }, 420);
      }
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchStartDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoomRef.current = zoom;
      dragOriginRef.current = null;
      suppressClickRef.current = true;
    }
  }, [zoom, cancelLongPress, openTileMenuAt, tileMenu]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartDistRef.current) {
      cancelLongPress();
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartDistRef.current > 10) {
        updateZoom(pinchStartZoomRef.current * (dist / pinchStartDistRef.current));
      }
      suppressClickRef.current = true;
      return;
    }

    if (pointersRef.current.size === 1 && dragOriginRef.current) {
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      if (Math.hypot(dx, dy) > 8) {
        cancelLongPress();
        suppressClickRef.current = true;
        const nextX = Math.max(-720, Math.min(720, dragOriginRef.current.camX - dx));
        const nextY = Math.max(-520, Math.min(520, dragOriginRef.current.camY - dy));
        camOffsetRef.current = { x: nextX, y: nextY };
        setIsPanned(Math.abs(nextX) > 2 || Math.abs(nextY) > 2);
      }
    }
  }, [updateZoom, cancelLongPress]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    cancelLongPress();
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragOriginRef.current = null;
    }
  }, [cancelLongPress]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    updateZoom(zoom + delta);
  };

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }} onWheel={handleWheel}>
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        onContextMenu={(e) => {
          e.preventDefault();
          cancelLongPress();
          openTileMenuAt(e.clientX, e.clientY);
        }}
        tabIndex={0}
        role="img"
        aria-label={`Game world: ${state.zone.name}. Tap a tile to walk, tap a character to talk or fight. Plus and minus keys zoom.`}
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") { e.preventDefault(); updateZoom(zoom + 0.15); }
          else if (e.key === "-" || e.key === "_") { e.preventDefault(); updateZoom(zoom - 0.15); }
          else if (e.key === "0") { e.preventDefault(); updateZoom(1.8); }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ width: "100%", height: "100%", display: "block", cursor: "pointer", touchAction: "none" }}
      />

      {/* Frame-time readout, on only with ?perf=1. */}
      {(settings.showFps || /(^|[?&])perf=1/.test(typeof window !== "undefined" ? window.location.search : "")) && (
        <div
          ref={perfRef}
          data-perf="readout"
          style={{
            position: "absolute",
            bottom: "calc(6px + env(safe-area-inset-bottom))",
            left: "calc(8px + env(safe-area-inset-left))",
            zIndex: 60,
            font: "bold 10px monospace", color: "#9CFF9C",
            background: "rgba(0,0,0,0.6)", padding: "2px 5px", borderRadius: 3,
            pointerEvents: "none",
          }}
        >…</div>
      )}

      {/* Interactive Zoom Controls HUD: sits under the minimap and orbs so it
          never covers the top-left status strip (title, coins, combat level). */}
      <div style={{
        position: "absolute",
        top: "calc(112px + env(safe-area-inset-top))",
        right: "calc(10px + env(safe-area-inset-right))",
        display: "flex",
        alignItems: "center",
        gap: 3,
        background: "rgba(18, 13, 10, 0.88)",
        border: "1.5px solid #5A442E",
        borderRadius: 4,
        padding: "2px 5px",
        boxShadow: "0 2px 6px rgba(0,0,0,0.6)",
        zIndex: 50,
      }}>
        {isPanned && (
          <button
            onClick={recenterCamera}
            title="Recenter Camera on Hero"
            style={{
              background: "linear-gradient(180deg, #1B5E20 0%, #0D3B12 100%)",
              border: "1px solid #66BB6A",
              color: "#E8F5E9",
              fontSize: 10,
              fontWeight: "bold",
              padding: "1px 6px",
              borderRadius: 3,
              cursor: "pointer",
            }}
          >
            🎯 Center
          </button>
        )}
        <button
          onClick={() => updateZoom(zoom - 0.15)}
          title="Zoom Out (−)"
          style={{
            background: "linear-gradient(180deg, #3E2B1E 0%, #24180F 100%)",
            border: "1px solid #6A4E38",
            color: "#FFD700",
            fontSize: 11,
            fontWeight: "bold",
            minWidth: 44,
            minHeight: 44,
            padding: "1px 6px",
            borderRadius: 3,
            cursor: "pointer",
          }}
        >
          ➖
        </button>
        <span
          onClick={() => updateZoom(1.35)}
          title="Reset Zoom"
          style={{
            color: "#D7CCC8",
            fontSize: 11,
            fontWeight: "bold",
            minWidth: 44,
            minHeight: 44,
            textAlign: "center",
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => updateZoom(zoom + 0.15)}
          title="Zoom In (+)"
          style={{
            background: "linear-gradient(180deg, #3E2B1E 0%, #24180F 100%)",
            border: "1px solid #6A4E38",
            color: "#FFD700",
            fontSize: 11,
            fontWeight: "bold",
            minWidth: 44,
            minHeight: 44,
            padding: "1px 6px",
            borderRadius: 3,
            cursor: "pointer",
          }}
        >
          ➕
        </button>
      </div>

      {/* Long-Press / Right-Click Touch Action Context Menu */}
      {tileMenu && (
        <div
          onClick={() => setTileMenu(null)}
          style={{ position: "absolute", inset: 0, zIndex: 90 }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: "absolute",
              left: Math.max(8, Math.min(tileMenu.w - 228, tileMenu.sx - 40)),
              top: Math.max(8, Math.min(tileMenu.h - 210, tileMenu.sy - 16)),
              width: 220,
              maxHeight: Math.max(150, tileMenu.h - 24),
              overflowY: "auto",
              background: "rgba(22, 16, 12, 0.96)",
              border: "1.5px solid #A9825B",
              borderRadius: 8,
              boxShadow: "0 10px 28px rgba(0,0,0,0.85)",
              padding: 6,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              userSelect: "none",
            }}
          >
            <div style={{ color: "#FFD700", fontSize: 10, fontWeight: "bold", padding: "2px 4px", borderBottom: "1px solid #4A3A2A" }}>
              Choose Action · Tile ({tileMenu.tx}, {tileMenu.ty})
            </div>
            {tileMenu.items.map(item => {
              const def = getItem(item.itemId);
              return (
                <button
                  key={item.id}
                  onClick={() => { onGroundItemClick(item); setTileMenu(null); }}
                  style={{
                    background: "linear-gradient(180deg, #2E241A 0%, #1C150E 100%)",
                    border: "1px solid #8D6E63",
                    color: "#A5D6A7",
                    fontSize: 10.5,
                    fontWeight: "bold",
                    padding: "6px 8px",
                    borderRadius: 5,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  🎒 Take {def.name}{item.amount > 1 ? ` ×${item.amount}` : ""}
                </button>
              );
            })}
            {tileMenu.entities.map(en => (
              <div key={en.id} style={{ display: "flex", gap: 4 }}>
                <button
                  onClick={() => { onEntityClick(en); setTileMenu(null); }}
                  style={{
                    flex: 1,
                    background: en.isCombatNpc
                      ? "linear-gradient(180deg, #6D1B1B 0%, #3E0F0F 100%)"
                      : "linear-gradient(180deg, #2E241A 0%, #1C150E 100%)",
                    border: en.isCombatNpc ? "1px solid #EF5350" : "1px solid #6A4E38",
                    color: "#FFF",
                    fontSize: 10,
                    fontWeight: "bold",
                    padding: "6px 8px",
                    borderRadius: 5,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  {en.isCombatNpc ? "⚔️ Attack" : en.isNpc ? "💬 Talk" : "⚒️ Use"} {en.name}
                  {en.combatLevel > 0 ? ` (Lv.${en.combatLevel})` : ""}
                </button>
                <button
                  onClick={() => {
                    setState(s => {
                      addChat(s, `🔍 ${en.emoji} ${en.name}: ${en.examineText || "An object of interest."}`, "#B3E5FC");
                    });
                    forceUpdate();
                    setTileMenu(null);
                  }}
                  title={`Examine ${en.name}`}
                  style={{
                    background: "#263238",
                    border: "1px solid #607D8B",
                    color: "#E0F7FA",
                    fontSize: 10,
                    fontWeight: "bold",
                    padding: "6px 8px",
                    borderRadius: 5,
                    cursor: "pointer",
                  }}
                >
                  🔍
                </button>
              </div>
            ))}
            {tileMenu.wisp && (
              <button
                onClick={() => { const w = tileMenu.wisp; setTileMenu(null); if (w) openWisp(w); }}
                style={{
                  background: "linear-gradient(180deg, #2A2140 0%, #171126 100%)",
                  border: "1px solid #9575CD",
                  color: "#EDE7F6",
                  fontSize: 11,
                  fontWeight: "bold",
                  padding: "6px 8px",
                  minHeight: 44,
                  borderRadius: 5,
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                🕯️ Read Wisp Note
              </button>
            )}
            <button
              onClick={() => {
                setState(s => {
                  s.combatTargetId = null;
                  s.skillingTargetId = null;
                  s.path = findPath(s, s.player.tileX, s.player.tileY, tileMenu.tx, tileMenu.ty);
                });
                forceUpdate();
                setTileMenu(null);
              }}
              style={{
                background: "#1B1510",
                border: "1px solid #4A3A2A",
                color: "#D7CCC8",
                fontSize: 10,
                padding: "5px 8px",
                borderRadius: 5,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              👣 Walk Here ({tileMenu.tx}, {tileMenu.ty})
            </button>
            <button
              onClick={() => setTileMenu(null)}
              style={{
                background: "transparent",
                border: "1px solid #3A2A1A",
                color: "#9E9E9E",
                fontSize: 9.5,
                padding: "4px 8px",
                borderRadius: 5,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Wisp Note reading card. Sized for the 844x390 landscape phone:
          width capped, height scrolls, Close is a full 44px target. */}
      {wispCard && (
        <div
          onClick={() => setWispCard(null)}
          style={{
            position: "absolute", inset: 0, zIndex: 95,
            background: "rgba(8, 6, 18, 0.55)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 10, boxSizing: "border-box",
          }}
        >
          <div
            role="dialog" aria-modal="true" aria-label={wispCard.note.title}
            onClick={e => e.stopPropagation()}
            style={{
              width: "min(92vw, 420px)",
              maxHeight: "calc(100% - 8px)",
              overflowY: "auto",
              background: "linear-gradient(180deg, #1D1730 0%, #120E20 100%)",
              border: `1.5px solid ${wispCard.note.kind === "trickster" ? "#AED581" : "#9575CD"}`,
              borderRadius: 10,
              boxShadow: "0 12px 32px rgba(0,0,0,0.85)",
              padding: "12px 14px",
              boxSizing: "border-box",
              color: "#EDE7F6",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: "bold", color: "#D1C4E9" }}>
              🕯️ {wispCard.note.title}
            </div>
            <div style={{
              fontSize: 10, marginTop: 2,
              color: wispCard.note.kind === "trickster" ? "#C5E1A5" : "#B39DDB",
              fontWeight: wispCard.note.kind === "trickster" ? "bold" : "normal",
            }}>
              {wispKindLabel(wispCard.note.kind)}
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.55, marginTop: 8 }}>
              “{wispCard.note.text}”
              <div style={{ fontSize: 10.5, color: "#B39DDB", marginTop: 4 }}>
                {wispSignature(wispCard.note.kind)}
              </div>
            </div>
            <div style={{ fontSize: 10, color: "#9E94B8", marginTop: 8 }}>
              Wisp Notes read: {wispReadCount(state.player.sideways)}/{WISP_NOTES.length}
              {wispCard.firstRead ? " · new note counted in your journal" : ""}
              {wispCard.healed > 0 ? ` · the wisp brightens: +${wispCard.healed} HP` : ""}
            </div>
            <button
              onClick={() => setWispCard(null)}
              autoFocus
              style={{
                marginTop: 10, width: "100%", minHeight: 44,
                background: "linear-gradient(180deg, #342A52 0%, #211A38 100%)",
                border: "1px solid #9575CD", borderRadius: 6,
                color: "#EDE7F6", fontSize: 12, fontWeight: "bold", cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Keyframes for the idle flash; kept local so no global stylesheet is needed. */}
      <style>{"@keyframes eldmereIdlePulse{0%,100%{opacity:.35}50%{opacity:1}}"}</style>

      {/* Idle Notification Edge Glow Flash */}
      {showIdleFlash && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          border: "4px solid rgba(255, 68, 68, 0.75)",
          boxShadow: "inset 0 0 40px rgba(255, 68, 68, 0.6)",
          pointerEvents: "none", zIndex: 9999,
          animation: "eldmereIdlePulse 0.9s ease-in-out infinite",
        }} />
      )}
    </div>
  );
};
