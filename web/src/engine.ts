import type {
  ZoneDefinition, ZoneEntitySpawn, GroundItem, HitMarker, DangerTile,
  ChatLogEntry, InventoryItem, EquipmentSlot, CombatStyle, FarmingPatchState,
  SlayerTask, EmberCaveState, HouseState, ActiveRiddle, RiddleStep, RaidState, HouseRoomType,
  GuildState, GrandMarketOffer, StoryQuestState, BountyState
} from "./types";
import { getZone } from "./data/zones";
import {
  COMBAT_NPCS, RESOURCES, FISHING_SPOTS, COOKING_CONFIG, SMELTING_CONFIG,
  SKILLS, HERBALISM_RECIPES, SLAYER_BOUNTY_OPTIONS, FURNITURE_RECIPES,
  RIDDLE_STEPS_DATABASE, BRINDLE_AGILITY_OBSTACLES, PETS_DATABASE,
  BATTLE_HONOURS, TREASURE_ALBUM_CATEGORIES,
  THIEVING_TARGETS, getLevelForXp, getXpForLevel
} from "./data/gameConfig";
import { getItem, ITEMS } from "./data/items";
import { soundEngine } from "./audio";
import { isQuestDone, storyOnKill, storyOnVisit, storyOnWave } from "./storyEngine";
import { NEW_SKILLS, deriveStats, applyCrit, mitigateDamage } from "./characterStats";
import { canEnterZone, deathPenalty, deathReclaimFee, type Gravestone } from "./progressionEngine";
import { rollAndDropKillLoot, recordCollection, registerLootItems, isUniqueItem } from "./lootEngine";

export interface WorldEntity {
  id: string;
  name: string;
  emoji: string;
  tileX: number;
  tileY: number;
  type: string;
  examineText: string;
  combatLevel: number;
  currentHp: number;
  maxHp: number;
  attackSpeed: number;
  maxHit: number;
  attackLevel: number;
  strengthLevel: number;
  defenceLevel: number;
  npcId?: string;
  aggressive: boolean;
  aggroRange: number;
  wanderRange: number;
  respawnTicks: number;
  spawnTileX: number;
  spawnTileY: number;
  isDead: boolean;
  deadTicks: number;
  isResource: boolean;
  isCombatNpc: boolean;
  isInteractiveObject: boolean;
  isNpc: boolean;
  isBlocked: boolean;
  depleted: boolean;
  depletedTicks: number;
  attackStyle?: string;
  attackRange?: number;
  chatterLines: string[];
  isBoss?: boolean;
  frozenTicks?: number;
}

export interface PlayerState {
  name: string;
  tileX: number;
  tileY: number;
  hp: number;
  maxHp: number;
  prayer: number;
  maxPrayer: number;
  specEnergy: number;
  specActive: boolean;
  runEnergy: number;
  skills: Record<string, { xp: number; level: number }>;
  inventory: (InventoryItem | null)[];
  equipment: Partial<Record<EquipmentSlot, string>>;
  bank: Record<string, number>;
  combatStyle: CombatStyle;
  combatLevel: number;
  class?: string;
  emoji?: string;
  tutorialStep?: number;
  questPoints: number;
  activePet?: string | null;
  autocastSpell?: string | null;
  frozenTicks?: number;
  activeSigils?: string[];
  activeRiddle?: ActiveRiddle | null;
  completedRiddles?: Record<string, number>;
  levelUpEvent?: { skillName: string; oldLevel: number; newLevel: number; emoji: string; announced?: boolean } | null;
  farmingPatches: FarmingPatchState[];
  slayerTask: SlayerTask | null;
  slayerPoints: number;
  emberCave: EmberCaveState;
  house: HouseState;
  raidState: RaidState | null;
  rooftopTokens: number;
  agilityLapCount: number;
  inEmberwilds: boolean;
  emberwildsLevel: number;
  isMarked: boolean;
  markedTicks: number;
  treasureAlbum: Record<string, number>;
  battleHonours: { completedTasks: string[]; kc: Record<string, number> };
  guild: GuildState | null;
  marketOffers: GrandMarketOffer[];
  cryptState: { wardensDefeated: Record<string, boolean>; chestsLooted: number };
  thornsRaidState: { active: boolean; currentRoom: number; verzaPhase: number; raidPoints: number; deaths: number; completed: boolean } | null;
  // Story update state (save-safe; defaulted in createInitialState/ensureStoryState)
  storyQuests: Record<string, StoryQuestState>;
  factionRep: Record<string, number>;
  titles: string[];
  activeTitle?: string | null;
  codexUnlocked: string[];
  bounties: Record<string, BountyState>;
  storyTrackedQuestId?: string | null;
  clockOffsetTicks?: number; // inn rest shifts the cosmetic day/night clock
  storyToast?: { title: string; at: number; qp?: number; coins?: number; item?: string; titleUnlocked?: string } | null; // transient, not saved
  gravestone?: Gravestone | null; // death penalty: reclaimable lost items
  dailyBlessingOn?: string | null; // local date key of the last claimed daily oath
  equipmentAffixes?: Record<string, { displayName: string; rarity: string; mods: Record<string, number> }>;
}

export interface GameState {
  zoneId: string;
  zone: ZoneDefinition;
  player: PlayerState;
  entities: WorldEntity[];
  groundItems: GroundItem[];
  hitMarkers: HitMarker[];
  dangerTiles: DangerTile[];
  chatLogs: ChatLogEntry[];
  path: { x: number; y: number }[];
  combatTargetId: string | null;
  skillingTargetId: string | null;
  tick: number;
  lastAttackedTick: number;
  npcAttackTick: number;
  isMoving: boolean;
}

export interface ShopItem {
  itemId: string;
  price: number;
}

export const SHOP_INVENTORIES: Record<string, ShopItem[]> = {
  npc_shopkeeper_general: [
    { itemId: "tinderbox", price: 50 },
    { itemId: "hammer", price: 10 },
    { itemId: "knife", price: 10 },
    { itemId: "bucket", price: 10 },
    { itemId: "pot", price: 10 },
    { itemId: "small_fishing_net", price: 100 },
    { itemId: "fly_fishing_rod", price: 500 },
    { itemId: "harpoon", price: 800 },
    { itemId: "feathers", price: 5 },
    { itemId: "bread", price: 12 },
    { itemId: "cooked_chicken", price: 60 },
    { itemId: "plank_oak", price: 350 },
    { itemId: "steel_nails", price: 5 },
    { itemId: "air_rune", price: 4 },
    { itemId: "water_rune", price: 4 },
    { itemId: "fire_rune", price: 4 },
    { itemId: "earth_rune", price: 4 },
    { itemId: "mind_rune", price: 3 },
    { itemId: "death_rune", price: 240 },
    { itemId: "blood_rune", price: 450 },
  ],
  npc_shopkeeper_weapons: [
    { itemId: "bronze_dagger", price: 10 },
    { itemId: "bronze_sword", price: 26 },
    { itemId: "bronze_scimitar", price: 32 },
    { itemId: "iron_scimitar", price: 112 },
    { itemId: "steel_scimitar", price: 400 },
    { itemId: "dragonscale_shield", price: 5000 },
    { itemId: "venomed_dragon_dagger", price: 120000 },
    { itemId: "granite_maul", price: 75000 },
    { itemId: "bronze_full_helm", price: 44 },
    { itemId: "bronze_plate_armor", price: 160 },
    { itemId: "bronze_plate_leggings", price: 80 },
    { itemId: "bronze_kite_shield", price: 68 },
    { itemId: "iron_full_helm", price: 150 },
    { itemId: "iron_plate_armor", price: 560 },
    { itemId: "iron_plate_leggings", price: 280 },
    { itemId: "iron_kite_shield", price: 238 },
    { itemId: "leather_gloves", price: 6 },
    { itemId: "leather_boots", price: 6 },
    { itemId: "bronze_axe", price: 100 },
    { itemId: "iron_axe", price: 500 },
    { itemId: "bronze_pickaxe", price: 100 },
    { itemId: "iron_pickaxe", price: 500 },
    { itemId: "shortbow", price: 50 },
    { itemId: "enchanted_shortbow", price: 3500 },
    { itemId: "bronze_arrow", price: 3 },
    { itemId: "iron_arrow", price: 8 },
  ],
  npc_leprechaun: [
    { itemId: "rake", price: 15 },
    { itemId: "seed_dibber", price: 15 },
    { itemId: "watering_can", price: 25 },
    { itemId: "moonleaf_seed", price: 25000 },
    { itemId: "frogflax_seed", price: 8000 },
    { itemId: "starwort_seed", price: 75000 },
    { itemId: "magic_seed", price: 120000 },
    { itemId: "vial_of_water", price: 10 },
    { itemId: "eye_of_newt", price: 15 },
    { itemId: "sweetroot_root", price: 150 },
    { itemId: "crushed_nest", price: 2500 },
  ],
  npc_emberkin_master: [
    { itemId: "ember_cape", price: 10000 },
    { itemId: "obsidian_cape", price: 2500 },
    { itemId: "obsidian_shield", price: 4500 },
    { itemId: "emberkin_maul", price: 6000 },
    { itemId: "super_combat_potion", price: 300 },
  ],
  npc_slayer_master: [
    { itemId: "slayer_helmet", price: 400 },
    { itemId: "slayer_gem", price: 1 },
    { itemId: "slayer_ring", price: 75 },
    { itemId: "herb_sack", price: 250 },
    { itemId: "moonleaf_seed", price: 50 },
    { itemId: "starwort_seed", price: 100 },
  ],
  npc_grace: [
    { itemId: "featherstep_hood", price: 35 },
    { itemId: "featherstep_top", price: 55 },
    { itemId: "featherstep_legs", price: 50 },
    { itemId: "featherstep_gloves", price: 30 },
    { itemId: "featherstep_boots", price: 40 },
    { itemId: "featherstep_cape", price: 40 },
    { itemId: "stamina_potion", price: 10 },
  ],
  npc_seed_master: [
    { itemId: "compost", price: 35 },
    { itemId: "supercompost", price: 250 },
    { itemId: "plant_cure", price: 40 },
    { itemId: "watermelon_seed", price: 150 },
    { itemId: "moon_grass_seed", price: 800 },
    { itemId: "papaya_seed", price: 3500 },
    { itemId: "moonleaf_seed", price: 25000 },
  ],
  npc_guild_clerk: [
    { itemId: "guild_charter", price: 100000 },
  ],
  npc_estate_agent: [
    { itemId: "saw", price: 25 },
    { itemId: "steel_nails", price: 5 },
    { itemId: "plank_wood", price: 100 },
    { itemId: "plank_oak", price: 350 },
    { itemId: "plank_teak", price: 950 },
    { itemId: "plank_mahogany", price: 2200 },
    { itemId: "bolt_of_cloth", price: 250 },
    { itemId: "marble_block", price: 50000 },
    { itemId: "gold_leaf", price: 130000 },
    { itemId: "house_teleport_tab", price: 800 },
  ],
  npc_kolvar: [
    { itemId: "dawnlight_cape", price: 250000 },
    { itemId: "duskfire_cape", price: 250000 },
    { itemId: "wildheart_cape", price: 250000 },
    { itemId: "bounty_tokens", price: 100 },
  ],
};

let hitIdCounter = 0;
let chatIdCounter = 0;
let dangerIdCounter = 0;

let lastBackupAt = 0;

// Bump this when the save shape changes, so a future build can migrate from a
// known point instead of guessing. A save without the field is version 1.
export const SAVE_VERSION = 2;

export function saveGameState(state: GameState): void {
  try {
    const saveData = {
      saveVersion: SAVE_VERSION,
      name: state.player.name,
      tileX: state.player.tileX,
      tileY: state.player.tileY,
      hp: state.player.hp,
      maxHp: state.player.maxHp,
      prayer: state.player.prayer,
      maxPrayer: state.player.maxPrayer,
      specEnergy: state.player.specEnergy,
      specActive: state.player.specActive,
      runEnergy: state.player.runEnergy,
      skills: state.player.skills,
      inventory: state.player.inventory,
      equipment: state.player.equipment,
      bank: state.player.bank,
      combatStyle: state.player.combatStyle,
      combatLevel: state.player.combatLevel,
      class: state.player.class,
      emoji: state.player.emoji,
      zoneId: state.zoneId,
      tutorialStep: state.player.tutorialStep ?? 0,
      questPoints: state.player.questPoints ?? 0,
      activePet: state.player.activePet ?? null,
      autocastSpell: state.player.autocastSpell ?? null,
      farmingPatches: state.player.farmingPatches ?? [],
      slayerTask: state.player.slayerTask ?? null,
      slayerPoints: state.player.slayerPoints ?? 0,
      emberCave: state.player.emberCave ?? { active: false, wave: 0, totalWaves: 10, killsThisWave: 0, totalKillsNeeded: 0, emberTokensEarned: 0 },
      house: state.player.house ?? { hasHouse: true, rooms: [{ id: "room_garden", type: "GARDEN", name: "Garden", gridX: 1, gridY: 1, furniture: {} }, { id: "room_parlour", type: "PARLOUR", name: "Parlour", gridX: 1, gridY: 0, furniture: {} }], housedPets: [] },
      storyQuests: state.player.storyQuests ?? {},
      factionRep: state.player.factionRep ?? {},
      titles: state.player.titles ?? [],
      activeTitle: state.player.activeTitle ?? null,
      codexUnlocked: state.player.codexUnlocked ?? [],
      bounties: state.player.bounties ?? {},
      storyTrackedQuestId: state.player.storyTrackedQuestId ?? null,
      clockOffsetTicks: state.player.clockOffsetTicks ?? 0,
      gravestone: state.player.gravestone ?? null,
      equipmentAffixes: state.player.equipmentAffixes ?? {},
      treasureAlbum: state.player.treasureAlbum ?? {},
      rooftopTokens: state.player.rooftopTokens ?? 0,
      agilityLapCount: state.player.agilityLapCount ?? 0,
      // These were saved only in memory: a guild, market offers, battle honours
      // and crypt progress vanished on every reload.
      activeSigils: state.player.activeSigils ?? [],
      battleHonours: state.player.battleHonours ?? { completedTasks: [], kc: {} },
      guild: state.player.guild ?? null,
      marketOffers: state.player.marketOffers ?? [],
      cryptState: state.player.cryptState ?? { wardensDefeated: {}, chestsLooted: 0 },
    };
    const previous = localStorage.getItem("dungeon_quest_player_save");
    if (previous && Date.now() - lastBackupAt > 60_000) {
      // Keep the last good save as a rollback point (one per minute).
      localStorage.setItem("dungeon_quest_player_backup", JSON.stringify({ at: Date.now(), data: previous }));
      lastBackupAt = Date.now();
    }
    localStorage.setItem("dungeon_quest_player_save", JSON.stringify(saveData));
  } catch (_e) {
    // Ignore storage issues in sandbox
  }
}

// Save migration: pre-1.0 builds used different internal IDs. Rename old
// IDs/keys in an imported or existing save so progress is never lost.
const LEGACY_SAVE_IDS: Record<string, string> = {
  tutorial_island: "starter_isle", cooks_assistant: "cooks_errand",
  restless_ghost: "restless_spirit", dragon_slayer: "embermaw_quest",
  spirit_tongue_amulet: "ghostspeak_amulet", anti_dragon_shield: "dragonscale_shield",
  clue_scroll: "riddle_scroll", clue_scroll_easy: "riddle_scroll_easy",
  clue_scroll_medium: "riddle_scroll_medium", clue_scroll_hard: "riddle_scroll_hard",
  clue_scroll_master: "riddle_scroll_master", blood_money: "bounty_tokens",
  armadyl_godsword: "skywarden_godblade", bandos_godsword: "warbringer_godblade",
  saradomin_godsword: "dawnlight_godblade", ancient_godsword: "ancient_godblade",
  abyssal_whip_blood: "voidlash_whip", draconic_visage: "ember_dragon_crest",
  fire_cape: "ember_cape", tokkul: "ember_tokens", tzhaar_ket_om: "emberkin_maul",
  pet_tztok_jad: "pet_magmaw", pet_olmlet: "pet_ulmlet", pet_chaos_elemental: "pet_chaos_wisp",
  pet_venenatis: "pet_venomara", pet_callisto: "pet_ursalor", pet_lil_zik: "pet_lil_thorn",
  clan_charter: "guild_charter", clan_hall: "guild_hall", player_house: "hero_cottage",
  deep_wilderness: "deep_emberwilds", barrows_crypts: "sunken_crypts",
  chambers_of_xeric: "chambers_of_the_deep", theatre_of_blood: "theatre_of_thorns",
  god_wars_dungeon: "shattered_gods_dungeon", crandor_isle: "cindervale_isle",
  crandor_ticket: "cindervale_ticket", mark_of_grace: "rooftop_token",
  herblore: "herbalism", marksOfGrace: "rooftopTokens", clan: "guild",
  geOffers: "marketOffers", collectionLog: "treasureAlbum",
  combatAchievements: "battleHonours", barrowsState: "cryptState",
  fightCave: "emberCave",
  tz_kih: "ember_bat", tz_kek: "ember_slug",
  tok_xil: "ember_ranger", yt_mejkot: "molten_healer",
};
function migrateLegacySave(value: any): any {
  if (Array.isArray(value)) return value.map(migrateLegacySave);
  if (value && typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) out[LEGACY_SAVE_IDS[k] ?? k] = migrateLegacySave(v);
    return out;
  }
  if (typeof value === "string") return LEGACY_SAVE_IDS[value] ?? value;
  return value;
}

// Old saves tracked quests as counters in `player.quests`. Fold them into the
// one story quest system so no progress is lost when the counters go away.
const LEGACY_QUEST_MAP: Record<string, string> = {
  cooks_errand: "act1_the_unlit_hearth",
  cooks_assistant: "act1_the_unlit_hearth",
  restless_spirit: "act1_whispers_in_the_crypt",
  restless_ghost: "act1_whispers_in_the_crypt",
  embermaw_quest: "act2_fall_of_embermaw",
  dragon_slayer: "act2_fall_of_embermaw",
};

function migrateLegacyQuests(saved: any): any {
  if (!saved || typeof saved !== "object") return saved;
  const old = saved.quests;
  if (old && typeof old === "object") {
    saved.storyQuests = saved.storyQuests ?? {};
    for (const [oldId, value] of Object.entries<any>(old)) {
      const newId = LEGACY_QUEST_MAP[oldId];
      if (!newId || typeof value !== "number" || value <= 0) continue;
      if (saved.storyQuests[newId]?.done) continue;
      saved.storyQuests[newId] = value >= 100
        ? { stage: 1, progress: [], done: true }
        : { stage: 1, progress: [] };
    }
  }
  delete saved.quests;
  delete saved.embermawQuest;
  return saved;
}

export function loadSavedPlayerState(): Partial<PlayerState> | null {
  try {
    const raw = localStorage.getItem("dungeon_quest_player_save");
    if (!raw) return null;
    return migrateLegacyQuests(migrateLegacySave(JSON.parse(raw)));
  } catch (_e) {
    return null;
  }
}

/** NEW_SKILLS as a flat list, whether characterStats exports an array or a record. */
export function newSkillDefs(): { id: string; name: string; iconEmoji: string }[] {
  const raw: any = NEW_SKILLS as any;
  const list: any[] = Array.isArray(raw) ? raw : Object.values(raw ?? {});
  return list
    .filter(d => d && typeof d.id === "string")
    .map(d => ({ id: d.id.toLowerCase(), name: d.name ?? d.id, iconEmoji: d.iconEmoji ?? d.icon ?? d.emoji ?? "✨" }));
}

/**
 * Default-init / sanitize story + expanded-skill state. Safe on old saves,
 * imported saves, and partially-shaped objects; never wipes valid progress.
 */
export function ensureStoryState(player: PlayerState): PlayerState {
  const p: any = player;
  if (!p.storyQuests || typeof p.storyQuests !== "object" || Array.isArray(p.storyQuests)) p.storyQuests = {};
  for (const [id, v] of Object.entries<any>(p.storyQuests)) {
    if (!v || typeof v !== "object") { p.storyQuests[id] = { stage: 0, progress: [] }; continue; }
    if (typeof v.stage !== "number") v.stage = 0;
    if (!Array.isArray(v.progress)) v.progress = [];
    v.progress = v.progress.map((n: any) => (typeof n === "number" && n > 0 ? n : 0));
  }
  if (!p.factionRep || typeof p.factionRep !== "object" || Array.isArray(p.factionRep)) p.factionRep = {};
  for (const [id, v] of Object.entries<any>(p.factionRep)) if (typeof v !== "number") delete p.factionRep[id];
  if (!Array.isArray(p.titles)) p.titles = [];
  p.titles = p.titles.filter((t: any) => typeof t === "string");
  if (typeof p.activeTitle !== "string") p.activeTitle = null;
  if (!Array.isArray(p.codexUnlocked)) p.codexUnlocked = [];
  p.codexUnlocked = p.codexUnlocked.filter((t: any) => typeof t === "string");
  if (!p.bounties || typeof p.bounties !== "object" || Array.isArray(p.bounties)) p.bounties = {};
  for (const [id, v] of Object.entries<any>(p.bounties)) {
    if (!v || typeof v !== "object") { p.bounties[id] = { progress: 0 }; continue; }
    if (typeof v.progress !== "number" || v.progress < 0) v.progress = 0;
  }
  if (typeof p.storyTrackedQuestId !== "string") p.storyTrackedQuestId = null;
  if (typeof p.clockOffsetTicks !== "number") p.clockOffsetTicks = 0;
  if (p.gravestone !== null && p.gravestone !== undefined) {
    const g = p.gravestone;
    if (!g || typeof g !== "object" || !Array.isArray(g.items)) p.gravestone = null;
    else {
      g.items = g.items.filter((i: any) => i && typeof i.itemId === "string" && i.amount > 0);
      if (g.items.length === 0) p.gravestone = null;
    }
  } else p.gravestone = null;
  if (!p.treasureAlbum || typeof p.treasureAlbum !== "object") p.treasureAlbum = {};
  if (!p.equipmentAffixes || typeof p.equipmentAffixes !== "object") p.equipmentAffixes = {};
  if (!p.skills || typeof p.skills !== "object") p.skills = {};
  for (const s of SKILLS) if (!p.skills[s.id]) p.skills[s.id] = { xp: s.defaultXp, level: s.defaultLevel };
  for (const s of newSkillDefs()) if (!p.skills[s.id]) p.skills[s.id] = { xp: 0, level: 1 };
  return player;
}

export function createInitialState(): GameState {
  registerLootItems();
  const saved = loadSavedPlayerState();
  const zoneId = (saved as any)?.zoneId ?? "starter_isle";
  const zone = getZone(zoneId);

  // Initialize all skills
  const skills: Record<string, { xp: number; level: number }> = {};
  for (const s of SKILLS) {
    skills[s.id] = { xp: s.defaultXp, level: s.defaultLevel };
  }
  // Expanded skills (characterStats): old saves gain them at level 1,
  // existing progress is restored below like any other skill.
  for (const s of newSkillDefs()) {
    if (!skills[s.id]) skills[s.id] = { xp: 0, level: 1 };
  }

  // Restore skills if saved. A cut-off or half-written save can hold null or
  // text here; keep the default skill instead of crashing the whole game.
  if (saved?.skills && typeof saved.skills === "object") {
    for (const [k, v] of Object.entries(saved.skills as Record<string, any>)) {
      if (!skills[k] || !v || typeof v !== "object") continue;
      const xp = Number(v.xp);
      const level = Number(v.level);
      if (!Number.isFinite(xp) || !Number.isFinite(level)) continue;
      skills[k] = { xp: Math.max(0, xp), level: Math.max(1, Math.min(99, Math.floor(level))) };
    }
  }

  // Starter inventory
  const inv: (InventoryItem | null)[] = new Array(28).fill(null);
  if (saved?.inventory) {
    for (let i = 0; i < 28; i++) {
      inv[i] = saved.inventory[i] ?? null;
    }
  } else {
    inv[0] = { itemId: "bronze_axe", amount: 1 };
    inv[1] = { itemId: "tinderbox", amount: 1 };
    inv[2] = { itemId: "small_fishing_net", amount: 1 };
    inv[3] = { itemId: "bread", amount: 5 };
    inv[4] = { itemId: "coins", amount: 100 };
    inv[5] = { itemId: "bronze_pickaxe", amount: 1 };
    inv[6] = { itemId: "hammer", amount: 1 };
    inv[7] = { itemId: "bucket", amount: 1 };
    inv[8] = { itemId: "pot", amount: 1 };
  }

  const initialPatches: FarmingPatchState[] = saved?.farmingPatches ?? [
    {
      id: "herb_patch_1",
      patchType: "HERB",
      seedId: null,
      stage: 0, // 0 = empty/weeds, 1 = seeded, 2 = growing, 3 = harvestable
      plantedTick: 0,
      harvestItemId: null,
      harvestQty: 0,
    },
    {
      id: "tree_patch_1",
      patchType: "TREE",
      seedId: null,
      stage: 0,
      plantedTick: 0,
      harvestItemId: null,
      harvestQty: 0,
    },
  ];

  const player: PlayerState = {
    name: saved?.name ?? "Adventurer",
    tileX: saved?.tileX ?? zone.spawnTileX,
    tileY: saved?.tileY ?? zone.spawnTileY,
    hp: saved?.hp ?? 10,
    maxHp: saved?.maxHp ?? 10,
    prayer: saved?.prayer ?? 1,
    maxPrayer: saved?.maxPrayer ?? 1,
    specEnergy: saved?.specEnergy ?? 100,
    specActive: saved?.specActive ?? false,
    runEnergy: saved?.runEnergy ?? 100,
    skills,
    inventory: inv,
    equipment: saved?.equipment ?? {},
    bank: saved?.bank ?? {},
    combatStyle: saved?.combatStyle ?? "ACCURATE",
    combatLevel: 3,
    class: saved?.class ?? "Wizard",
    emoji: saved?.emoji ?? "🧙‍♂️",
    tutorialStep: saved?.tutorialStep ?? 0,
    questPoints: saved?.questPoints ?? 0,
    activePet: saved?.activePet ?? null,
    autocastSpell: saved?.autocastSpell ?? null,
    frozenTicks: 0,
    activeSigils: saved?.activeSigils ?? [],
    activeRiddle: null,
    levelUpEvent: null,
    farmingPatches: initialPatches,
    slayerTask: saved?.slayerTask ?? null,
    slayerPoints: saved?.slayerPoints ?? 0,
    emberCave: saved?.emberCave ?? { active: false, wave: 0, totalWaves: 10, killsThisWave: 0, totalKillsNeeded: 0, emberTokensEarned: 0 },
    house: saved?.house ?? {
      hasHouse: true,
      rooms: [
        { id: "room_garden", type: "GARDEN", name: "Formal Garden", gridX: 1, gridY: 1, furniture: {} },
        { id: "room_parlour", type: "PARLOUR", name: "Parlour", gridX: 1, gridY: 0, furniture: {} },
      ],
      housedPets: [],
    },
    raidState: null,
    rooftopTokens: saved?.rooftopTokens ?? 0,
    agilityLapCount: saved?.agilityLapCount ?? 0,
    inEmberwilds: false,
    emberwildsLevel: 0,
    isMarked: false,
    markedTicks: 0,
    treasureAlbum: saved?.treasureAlbum ?? {},
    battleHonours: saved?.battleHonours ?? { completedTasks: [], kc: {} },
    guild: saved?.guild ?? null,
    marketOffers: saved?.marketOffers ?? [],
    cryptState: saved?.cryptState ?? { wardensDefeated: {}, chestsLooted: 0 },
    thornsRaidState: null,
    storyQuests: (saved as any)?.storyQuests ?? {},
    factionRep: (saved as any)?.factionRep ?? {},
    titles: (saved as any)?.titles ?? [],
    activeTitle: (saved as any)?.activeTitle ?? null,
    codexUnlocked: (saved as any)?.codexUnlocked ?? [],
    bounties: (saved as any)?.bounties ?? {},
    storyTrackedQuestId: (saved as any)?.storyTrackedQuestId ?? null,
    clockOffsetTicks: (saved as any)?.clockOffsetTicks ?? 0,
    storyToast: null,
    gravestone: (saved as any)?.gravestone ?? null,
    equipmentAffixes: (saved as any)?.equipmentAffixes ?? {},
  };
  ensureStoryState(player);

  recalcCombatLevel(player);
  // Old saves could hold more HP or prayer than the skill level allows.
  if (player.hp > player.maxHp) player.hp = player.maxHp;
  if (player.prayer > player.maxPrayer) player.prayer = player.maxPrayer;

  const state: GameState = {
    zoneId,
    zone,
    player,
    entities: spawnEntities(zone),
    groundItems: [],
    hitMarkers: [],
    dangerTiles: [],
    chatLogs: [
      { id: chatIdCounter++, message: "⚔️ Welcome to Eldmere: The Ninth Oath!", color: "#FFD700" },
      { id: chatIdCounter++, message: "💾 Auto-save active: Progress saves to local state.", color: "#4CAF50" },
    ],
    path: [],
    combatTargetId: null,
    skillingTargetId: null,
    tick: 0,
    lastAttackedTick: 0,
    npcAttackTick: 0,
    isMoving: false,
  };

  return state;
}

export function spawnEntities(zone: ZoneDefinition): WorldEntity[] {
  return zone.entities.map(s => {
    const isCombat = !!s.isCombatNpc;
    const isRes = !!s.isResource;
    const isObj = !!s.isInteractiveObject;
    const isNpcOnly = !!s.isNpc && !isCombat;
    const combatConf = COMBAT_NPCS[s.entityType];
    const tunedHp = combatConf?.hp ?? 1;
    const tunedMaxHit = combatConf?.maxHit ?? 1;

    return {
      id: s.id,
      name: s.name,
      emoji: s.emoji,
      tileX: s.tileX,
      tileY: s.tileY,
      type: s.entityType,
      examineText: s.examineText,
      combatLevel: combatConf?.combatLevel ?? s.combatLevel ?? 0,
      currentHp: tunedHp,
      maxHp: tunedHp,
      attackSpeed: combatConf?.attackSpeed ?? 4,
      maxHit: tunedMaxHit,
      attackLevel: combatConf?.attackLevel ?? 1,
      strengthLevel: combatConf?.strengthLevel ?? 1,
      defenceLevel: combatConf?.defenceLevel ?? 1,
      npcId: s.entityType in COMBAT_NPCS ? s.entityType : undefined,
      aggressive: combatConf?.aggressive ?? false,
      aggroRange: combatConf?.aggroRange ?? 3,
      wanderRange: s.wanderRadius ?? 0,
      respawnTicks: combatConf?.respawnTicks ?? 20,
      spawnTileX: s.tileX,
      spawnTileY: s.tileY,
      isDead: false,
      deadTicks: 0,
      isResource: isRes,
      isCombatNpc: isCombat,
      isInteractiveObject: isObj,
      isNpc: isNpcOnly,
      isBlocked: s.isBlocked ?? false,
      depleted: false,
      depletedTicks: 0,
      attackStyle: combatConf?.attackStyle ?? "MELEE",
      chatterLines: s.chatterLines ?? [],
      isBoss: combatConf?.isBoss ?? false,
      frozenTicks: 0,
    };
  });
}

export function isBlocked(state: GameState, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= state.zone.width || ty >= state.zone.height) return true;
  const key = `${tx},${ty}`;
  if (state.zone.blockedTiles.has(key)) return true;
  for (const e of state.entities) {
    if (e.isBlocked && !e.depleted && !e.isDead && e.tileX === tx && e.tileY === ty) return true;
  }
  return false;
}

export function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

// A* pathfinding
export function findPath(state: GameState, sx: number, sy: number, gx: number, gy: number): { x: number; y: number }[] {
  if (sx === gx && sy === gy) return [];
  const startKey = `${sx},${sy}`;
  const openSet = new Set<string>([startKey]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  gScore.set(startKey, 0);

  const fScore = new Map<string, number>();
  fScore.set(startKey, dist(sx, sy, gx, gy));

  let iterations = 0;
  while (openSet.size > 0 && iterations < 500) {
    iterations++;
    let currentKey = "";
    let lowestF = Infinity;
    for (const k of openSet) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) { lowestF = f; currentKey = k; }
    }
    const [cx, cy] = currentKey.split(",").map(Number);
    if (cx === gx && cy === gy) {
      // Reconstruct
      const path: { x: number; y: number }[] = [];
      let curr = currentKey;
      while (cameFrom.has(curr)) {
        const [px, py] = curr.split(",").map(Number);
        path.unshift({ x: px, y: py });
        curr = cameFrom.get(curr)!;
      }
      return path;
    }

    openSet.delete(currentKey);

    const neighbors = [
      { x: cx + 1, y: cy }, { x: cx - 1, y: cy },
      { x: cx, y: cy + 1 }, { x: cx, y: cy - 1 },
      { x: cx + 1, y: cy + 1 }, { x: cx - 1, y: cy - 1 },
      { x: cx + 1, y: cy - 1 }, { x: cx - 1, y: cy + 1 },
    ];

    for (const n of neighbors) {
      if (n.x !== gx || n.y !== gy) {
        if (isBlocked(state, n.x, n.y)) continue;
      }
      const nKey = `${n.x},${n.y}`;
      const isDiag = n.x !== cx && n.y !== cy;
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + (isDiag ? 1.4 : 1.0);

      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, currentKey);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + dist(n.x, n.y, gx, gy));
        openSet.add(nKey);
      }
    }
  }

  // Fallback straight line
  const directPath: { x: number; y: number }[] = [];
  let cx = sx, cy = sy;
  while (cx !== gx || cy !== gy) {
    if (cx < gx) cx++; else if (cx > gx) cx--;
    if (cy < gy) cy++; else if (cy > gy) cy--;
    directPath.push({ x: cx, y: cy });
    if (directPath.length > 20) break;
  }
  return directPath;
}

export function recalcCombatLevel(player: PlayerState) {
  const atk = getSkillLevel(player, "attack");
  const str = getSkillLevel(player, "strength");
  const def = getSkillLevel(player, "defence");
  const hp = getSkillLevel(player, "hitpoints");
  const pray = getSkillLevel(player, "prayer");
  const rng = getSkillLevel(player, "ranged");
  const mag = getSkillLevel(player, "magic");

  const base = 0.25 * (def + hp + Math.floor(pray / 2));
  const melee = 0.325 * (atk + str);
  const ranged = 0.325 * (Math.floor(rng * 1.5));
  const magic = 0.325 * (Math.floor(mag * 1.5));

  player.combatLevel = Math.max(3, Math.floor(base + Math.max(melee, ranged, magic)));
  player.maxHp = hp;
  player.maxPrayer = pray;
}

export function getSkillLevel(player: PlayerState, skill: string): number {
  return player.skills[skill.toLowerCase()]?.level ?? 1;
}

export function addXp(player: PlayerState, skillName: string, xp: number) {
  const sk = skillName.toLowerCase();
  if (!player.skills[sk]) player.skills[sk] = { xp: 0, level: 1 };
  const oldLevel = player.skills[sk].level;
  player.skills[sk].xp += xp;
  const newLevel = getLevelForXp(player.skills[sk].xp);
  if (newLevel > oldLevel) {
    player.skills[sk].level = newLevel;
    recalcCombatLevel(player);
    const def = SKILLS.find(s => s.id === sk);
    player.levelUpEvent = {
      skillName: def?.name ?? skillName,
      oldLevel,
      newLevel,
      emoji: def?.iconEmoji ?? "✨",
      announced: false,
    };
    soundEngine.playLevelUpJingle();
  }
}

export function getEquipmentBonus(player: PlayerState, bonusKey: keyof typeof ITEMS["bronze_dagger"]): number {
  let total = 0;
  for (const itemId of Object.values(player.equipment)) {
    if (!itemId) continue;
    const def = getItem(itemId);
    const val = (def as any)[bonusKey];
    if (typeof val === "number") total += val;
  }
  // Rolled affix mods on worn gear (loot.ts instances).
  for (const affix of Object.values(player.equipmentAffixes ?? {})) {
    const mod = affix?.mods?.[bonusKey as string];
    if (typeof mod === "number") total += mod;
  }
  return total;
}

export function getWeaponDef(player: PlayerState) {
  const weaponId = player.equipment.WEAPON;
  return weaponId ? getItem(weaponId) : null;
}

export function addToInventory(player: PlayerState, itemId: string, amount = 1): boolean {
  const def = getItem(itemId);
  if (def.isStackable) {
    const existing = player.inventory.find(s => s && s.itemId === itemId);
    if (existing) {
      existing.amount += amount;
      return true;
    }
  }
  // Find empty slot
  const emptyIdx = player.inventory.findIndex(s => s === null);
  if (emptyIdx === -1) return false;
  player.inventory[emptyIdx] = { itemId, amount };
  return true;
}

export function removeFromInventory(player: PlayerState, itemId: string, amount = 1): boolean {
  const def = getItem(itemId);
  if (def.isStackable) {
    const slot = player.inventory.find(s => s && s.itemId === itemId);
    if (!slot || slot.amount < amount) return false;
    slot.amount -= amount;
    if (slot.amount <= 0) {
      const idx = player.inventory.indexOf(slot);
      player.inventory[idx] = null;
    }
    return true;
  }
  // Remove non-stackable items one at a time. A slot can still hold more than
  // one (the starting bread gives five in one slot), and emptying the whole
  // slot made the hero lose the pile when they ate one.
  let have = 0;
  for (const slot of player.inventory) if (slot?.itemId === itemId) have += slot.amount;
  if (have < amount) return false;
  let remaining = amount;
  for (let i = 0; i < player.inventory.length && remaining > 0; i++) {
    const slot = player.inventory[i];
    if (!slot || slot.itemId !== itemId) continue;
    const take = Math.min(slot.amount, remaining);
    slot.amount -= take;
    remaining -= take;
    if (slot.amount <= 0) player.inventory[i] = null;
  }
  return true;
}

export function countItem(player: PlayerState, itemId: string): number {
  let count = 0;
  for (const s of player.inventory) {
    if (s && s.itemId === itemId) count += s.amount;
  }
  return count;
}

export function addChat(state: GameState, message: string, color = "#FFF") {
  state.chatLogs.push({ id: chatIdCounter++, message, color });
  if (state.chatLogs.length > 50) state.chatLogs.shift();
}

export function addHitMarker(state: GameState, tileX: number, tileY: number, damage: number, isHeal = false, isSpec = false) {
  state.hitMarkers.push({ id: hitIdCounter++, damage, tileX, tileY, isHeal, isSpec, timestamp: Date.now() });
  if (state.hitMarkers.length > 30) state.hitMarkers.shift();
}

export function addDangerTile(state: GameState, x: number, y: number, explodeTick: number, damage: number, label: string, sourceNpcName: string) {
  state.dangerTiles.push({
    id: `danger_${dangerIdCounter++}`,
    x,
    y,
    explodeTick,
    damage,
    label,
    sourceNpcName,
  });
}

// Combat formulas

/**
 * Equipment-bonus accessor passed to characterStats.deriveStats and
 * CharacterSheet: callable as equipBonus("strengthBonus") and also carries
 * the common totals as properties, so either consumer shape works.
 */
export function equipmentBonusAccessor(player: PlayerState): any {
  const fn: any = (key: string) => getEquipmentBonus(player, key as any);
  for (const k of ["attackBonus","attackSlash","attackCrush","attackStab","attackRanged","attackMagic",
    "defenceMelee","defenceRanged","defenceMagic","strengthBonus","rangedStrengthBonus",
    "magicDamageBonusPercent","prayerBonus"]) fn[k] = getEquipmentBonus(player, k as any);
  return fn;
}

export function playerDerivedStats(player: PlayerState): any {
  try { return deriveStats(player as any) ?? {}; }
  catch { return {}; }
}

function frac(v: any): number | null {
  if (typeof v !== "number" || !isFinite(v)) return null;
  if (v >= 0 && v <= 1) return v;
  if (v > 1 && v <= 100) return v / 100; // percent form
  return null;
}

/**
 * Crit roll for player-dealt damage. Uses characterStats.applyCrit when it
 * returns a sane number/object, else falls back to critChance/critMultiplier
 * from deriveStats. `roll` is injectable for deterministic tests.
 */
export function applyPlayerCrit(player: PlayerState, damage: number, roll: number = Math.random()): { damage: number; crit: boolean } {
  if (damage <= 0) return { damage, crit: false };
  const stats = playerDerivedStats(player);
  const chance = frac(stats.critChance) ?? 0;
  const mult = typeof stats.critMultiplier === "number" && stats.critMultiplier > 1 ? stats.critMultiplier : 1.5;
  const isCrit = roll < chance;
  if (!isCrit) return { damage, crit: false };
  try {
    const out: any = (applyCrit as any)(damage, stats, roll);
    const d = typeof out === "number" ? out : out?.damage;
    if (typeof d === "number" && isFinite(d) && d >= damage) return { damage: Math.floor(d), crit: true };
  } catch { /* fall through to formula */ }
  return { damage: Math.max(damage + 1, Math.floor(damage * mult)), crit: true };
}

/**
 * Mitigation for damage dealt TO the player. Uses characterStats.mitigateDamage
 * when sane, else damageReduction + elemental resistance from deriveStats.
 * Never increases damage, never goes below 0.
 */
export function mitigatePlayerDamage(player: PlayerState, damage: number, damageType?: string): number {
  if (damage <= 0) return 0;
  const stats = playerDerivedStats(player);
  try {
    const out: any = (mitigateDamage as any)(damage, stats, damageType);
    const d = typeof out === "number" ? out : out?.damage;
    if (typeof d === "number" && isFinite(d) && d >= 0 && d <= damage) return Math.floor(d);
  } catch { /* fall through to formula */ }
  let reduction = frac(stats.damageReduction) ?? 0;
  const res = damageType ? frac(stats.resistances?.[damageType]) : null;
  if (res !== null) reduction = 1 - (1 - reduction) * (1 - res);
  reduction = Math.min(0.75, reduction); // balance cap: derived stats soften, never negate a fight
  return Math.max(0, Math.floor(damage * (1 - reduction)));
}

/** A bow or crossbow uses the Ranged skill and ranged bonuses, not melee. */
function weaponIsRanged(player: PlayerState): boolean {
  const w = getWeaponDef(player);
  return !!w && (w.attackRanged ?? 0) > (w.attackBonus ?? 0);
}

export function calcMaxHit(player: PlayerState): number {
  const ranged = weaponIsRanged(player);
  const level = getSkillLevel(player, ranged ? "ranged" : "strength");
  const bonus = getEquipmentBonus(player, ranged ? "rangedStrengthBonus" : "strengthBonus");
  return Math.max(1, Math.floor((level * (bonus + 64)) / 640 + 1));
}

export function calcHitChance(player: PlayerState, target: WorldEntity): number {
  const ranged = weaponIsRanged(player);
  const atkLevel = getSkillLevel(player, ranged ? "ranged" : "attack");
  const atkBonus = ranged
    ? getEquipmentBonus(player, "attackRanged")
    : getEquipmentBonus(player, "attackBonus") + getEquipmentBonus(player, "attackSlash");
  const defLevel = target.defenceLevel;
  let baseChance = 0.6 + (atkLevel + atkBonus - defLevel) * 0.003;
  const acc = frac(playerDerivedStats(player).accuracy);
  if (acc !== null) baseChance += (acc - 0.75) * 0.2; // small nudge, capped by clamp below
  return Math.max(0.2, Math.min(0.95, baseChance));
}

// What each weapon's special attack does. Every weapon that advertises a
// special needs an entry here, or the spec button costs energy and does
// nothing. Keyed by the current item ids.
const SPECIAL_ATTACKS: Record<string, { hits?: number; acc?: number; dmg?: number; heal?: boolean; run?: boolean }> = {
  dragon_dagger_p: { hits: 2, acc: 1.15, dmg: 1.15 },
  venomed_dragon_dagger: { hits: 2, acc: 1.15, dmg: 1.15 },
  dragon_scimitar: { acc: 1.25, dmg: 1.25 },
  granite_maul: { acc: 1.2, dmg: 1.1 },
  magic_shortbow: { hits: 2 },
  twisted_bow: { hits: 2, acc: 1.1, dmg: 2.0 },
  armadyl_godsword: { acc: 1.25, dmg: 1.375 },
  ancient_godsword: { acc: 1.2, dmg: 1.25, heal: true },
  elder_maul: { acc: 1.1, dmg: 1.35 },
  dragon_pickaxe: { acc: 1.2, dmg: 1.15 },
  dharoks_greataxe: { hits: 2, dmg: 1.4 },
  armadyl_crossbow: { acc: 2.0, dmg: 1.6 },
  scythe_of_vitur: { hits: 3, acc: 1.1, dmg: 1.2 },
  abyssal_whip_blood: { acc: 1.25, run: true },
};

/** True when this item's special attack has a real effect. */
export function hasSpecialAttackEffect(itemId: string): boolean {
  return !!SPECIAL_ATTACKS[itemId];
}

export function playerAttackNpc(state: GameState, target: WorldEntity) {
  if (target.isDead) return;
  const player = state.player;
  const weapon = getWeaponDef(player);

  // Check Magic Autocasting
  if (player.autocastSpell) {
    castSpell(state, player.autocastSpell, target);
    return;
  }

  let hitCount = 1;
  let accuracyMult = 1.0;
  let damageMult = 1.0;
  let isSpecHit = false;

  // Execute Special Attack
  if (player.specActive && weapon?.specialAttackCost) {
    if (player.specEnergy >= weapon.specialAttackCost) {
      player.specEnergy -= weapon.specialAttackCost;
      isSpecHit = true;
      addChat(state, `⚡ Special Attack: ${weapon.specialAttackName}!`, "#FFD700");

      const spec = SPECIAL_ATTACKS[weapon.id];
      if (spec) {
        hitCount = spec.hits ?? 1;
        accuracyMult = spec.acc ?? 1;
        damageMult = spec.dmg ?? 1;
      }
    } else {
      addChat(state, "You don't have enough Special Attack energy!", "#FF4444");
      player.specActive = false;
    }
  }

  const baseMaxHit = calcMaxHit(player);
  const maxHit = Math.floor(baseMaxHit * damageMult);
  const baseHitChance = calcHitChance(player, target);
  const hitChance = Math.min(0.98, baseHitChance * accuracyMult);

  let totalDamage = 0;
  for (let i = 0; i < hitCount; i++) {
    let damage = 0;
    if (Math.random() < hitChance) {
      damage = Math.floor(Math.random() * (maxHit + 1));
    }
    const crit = applyPlayerCrit(player, damage);
    damage = crit.damage;
    if (crit.crit) addChat(state, `💥 Critical hit on ${target.name} for ${damage}!`, "#FFEE33");
    target.currentHp -= damage;
    totalDamage += damage;
    addHitMarker(state, target.tileX, target.tileY, damage, false, isSpecHit);

    // Special attacks that drain life or run energy.
    const specFx = isSpecHit && weapon ? SPECIAL_ATTACKS[weapon.id] : undefined;
    if (specFx && damage > 0) {
      if (specFx.heal) {
        const heal = Math.floor(damage * 0.5);
        player.hp = Math.min(player.maxHp, player.hp + heal);
        addChat(state, `🩸 Blood Siphon healed you for ${heal} HP!`, "#E040FB");
      }
      if (specFx.run) {
        player.runEnergy = Math.min(100, (player.runEnergy ?? 100) + 30);
      }
    }
  }

  soundEngine.playAttackSound(isSpecHit ? "spec" : (weapon?.attackRanged ? "ranged" : "melee"));
  // The practice dummy takes hits and never hits back, so it must not train a
  // skill: free, endless XP would break the level curve.
  if (totalDamage > 0) {
    soundEngine.playHitSound(isSpecHit, false);
    const style = player.combatStyle;
    // Early combat training bonus: below combat 20 a hit teaches 4x as much.
    // The first-ten-minutes probe measured 63.6 minutes from combat 9 to 10,
    // because a low-level hero misses most swings on a level-5 goblin. Quest
    // rewards are not boosted, so the story keeps its own pace.
    const early = (player.combatLevel ?? 3) < 20 ? 4 : 1;
    if (target.type !== "practice_dummy") {
      if (style === "ACCURATE") addXp(player, "attack", Math.round(totalDamage * 4 * early));
      else if (style === "AGGRESSIVE") addXp(player, "strength", Math.round(totalDamage * 4 * early));
      else if (style === "DEFENSIVE") addXp(player, "defence", Math.round(totalDamage * 4 * early));
      addXp(player, "hitpoints", Math.round(totalDamage * 1.33 * early));
    }
  }

  if (target.currentHp <= 0) {
    target.currentHp = 0;
    target.isDead = true;
    target.deadTicks = 0;
    handleNpcDeath(state, target);
  }
}

export function castSpell(state: GameState, spellId: string, target: WorldEntity) {
  const player = state.player;
  if (target.isDead) return;

  if (spellId === "glacial_barrage") {
    if (countItem(player, "water_rune") < 6 || countItem(player, "death_rune") < 4 || countItem(player, "blood_rune") < 2) {
      addChat(state, "You need 6 Water, 4 Death, and 2 Blood runes for Glacial Barrage!", "#FF4444");
      return;
    }
    removeFromInventory(player, "water_rune", 6);
    removeFromInventory(player, "death_rune", 4);
    removeFromInventory(player, "blood_rune", 2);

    const magLevel = getSkillLevel(player, "magic");
    const maxDamage = 26 + Math.floor(magLevel / 5);
    let damage = Math.floor(Math.random() * (maxDamage + 1));
    damage = applyPlayerCrit(player, damage).damage;

    target.currentHp -= damage;
    target.frozenTicks = 8; // Freeze for 8 ticks
    soundEngine.playMagicCast("glacial_barrage");
    addHitMarker(state, target.tileX, target.tileY, damage, false, true);
    if (target.type !== "practice_dummy") {
      addXp(player, "magic", damage * 4 + 52);
      addXp(player, "hitpoints", Math.floor(damage * 1.33));
    }
    addChat(state, `❄️ Glacial Barrage froze ${target.name} for 8 ticks! (Hit: ${damage})`, "#00E5FF");
  } else if (spellId === "fire_blast") {
    if (countItem(player, "fire_rune") < 4 || countItem(player, "air_rune") < 3 || countItem(player, "chaos_rune") < 1) {
      addChat(state, "You need 4 Fire, 3 Air, and 1 Chaos rune for Fire Blast!", "#FF4444");
      return;
    }
    removeFromInventory(player, "fire_rune", 4);
    removeFromInventory(player, "air_rune", 3);
    removeFromInventory(player, "chaos_rune", 1);

    const magLevel = getSkillLevel(player, "magic");
    const maxDamage = 16 + Math.floor(magLevel / 6);
    let damage = Math.floor(Math.random() * (maxDamage + 1));
    damage = applyPlayerCrit(player, damage).damage;

    target.currentHp -= damage;
    soundEngine.playMagicCast("fire_blast");
    addHitMarker(state, target.tileX, target.tileY, damage, false, true);
    if (target.type !== "practice_dummy") {
      addXp(player, "magic", damage * 4 + 35);
      addXp(player, "hitpoints", Math.floor(damage * 1.33));
    }
    addChat(state, `🔥 Fire Blast struck ${target.name} for ${damage} damage!`, "#FF5722");
  } else {
    // Wind Strike
    if (countItem(player, "air_rune") < 1 || countItem(player, "mind_rune") < 1) {
      addChat(state, "You need 1 Air and 1 Mind rune for Wind Strike!", "#FF4444");
      return;
    }
    removeFromInventory(player, "air_rune", 1);
    removeFromInventory(player, "mind_rune", 1);

    const magLevel = getSkillLevel(player, "magic");
    const maxDamage = 8 + Math.floor(magLevel / 8);
    let damage = Math.floor(Math.random() * (maxDamage + 1));
    damage = applyPlayerCrit(player, damage).damage;

    target.currentHp -= damage;
    soundEngine.playMagicCast("wind_strike");
    addHitMarker(state, target.tileX, target.tileY, damage, false, false);
    if (target.type !== "practice_dummy") {
      addXp(player, "magic", damage * 4 + 10);
      addXp(player, "hitpoints", Math.floor(damage * 1.33));
    }
    addChat(state, `💨 Wind Strike dealt ${damage} damage!`, "#81D4FA");
  }

  if (target.currentHp <= 0) {
    target.currentHp = 0;
    target.isDead = true;
    target.deadTicks = 0;
    handleNpcDeath(state, target);
  }
}

export function npcAttackPlayer(state: GameState, npc: WorldEntity) {
  const player = state.player;
  if (player.hp <= 0) return;

  // Boss Dragonfire handling for Embermaw
  if (npc.type === "boss_embermaw") {
    const hasAntiDragonShield = player.equipment.SHIELD === "dragonscale_shield";
    let damage = Math.floor(Math.random() * 26) + 4;
    if (hasAntiDragonShield) {
      damage = Math.floor(damage * 0.15); // Shield absorbs 85% of dragonfire!
      addChat(state, "🛡️ Your Dragonscale Shield absorbs the incinerating dragonfire!", "#4CAF50");
    } else {
      addChat(state, "🔥 EMBERMAW'S DRAGONFIRE ROASTS YOU! Equip an Dragonscale Shield!", "#FF1744");
    }
    damage = mitigatePlayerDamage(player, damage, "fire");
    player.hp -= damage;
    soundEngine.playHitSound(false, true);
    addHitMarker(state, player.tileX, player.tileY, damage);
    if (player.hp <= 0) { player.hp = 0; handlePlayerDeath(state); }
    return;
  }

  let damage = 0;
  const evasion = frac(playerDerivedStats(player).evasion);
  const dodged = evasion !== null && Math.random() < Math.min(0.35, evasion * 0.5);
  if (!dodged && Math.random() < 0.6) {
    damage = Math.floor(Math.random() * (npc.maxHit + 1));
  }
  const defBonus = getEquipmentBonus(player, "defenceMelee");
  if (defBonus > 0 && damage > 0) {
    damage = Math.max(0, damage - Math.floor(defBonus / 10));
  }
  damage = mitigatePlayerDamage(player, damage);
  player.hp -= damage;
  if (damage > 0) {
    soundEngine.playHitSound(false, true);
  }
  addHitMarker(state, player.tileX, player.tileY, damage);
  if (player.hp <= 0) {
    player.hp = 0;
    handlePlayerDeath(state);
  }
}

function handleNpcDeath(state: GameState, npc: WorldEntity) {
  // Story/bounty kill hook first: objectives may target entities with no
  // combat config, and progress must count even then.
  storyOnKill(state, npc.type, npc.id);
  // Tutorial step changes before the config check, so a kill always counts.
  if (npc.type === "giant_rat" && state.player.tutorialStep === 6) {
    state.player.tutorialStep = 7;
    addChat(state, "Tutorial Update: You defeated a Giant Rat! Talk to the Combat Instructor.", "#FFD700");
  }

  const config = COMBAT_NPCS[npc.npcId ?? npc.type];
  if (!config) return;
  addChat(state, `🏆 ${npc.name} has been defeated!`, "#4CAF50");
  // Kill counters feed Battle Honours and the Bestiary.
  recordNpcKill(state, npc.type);

  // Slayer Task Tracker Hook
  if (state.player.slayerTask && (state.player.slayerTask.monsterType === npc.type || state.player.slayerTask.monsterType === npc.npcId)) {
    state.player.slayerTask.countRemaining--;
    addXp(state.player, "slayer", Math.floor(config.hp * 1.5));
    if (state.player.slayerTask.countRemaining <= 0) {
      const pts = state.player.slayerTask.pointsReward;
      const xp = state.player.slayerTask.xpReward;
      state.player.slayerPoints += pts;
      addXp(state.player, "slayer", xp);
      addChat(state, `🎉 SLAYER TASK COMPLETE: You earned +${pts} Slayer Points and +${xp} Slayer XP!`, "#FFD700");
      soundEngine.playQuestCompleteFanfare();
      state.player.slayerTask = null;
    } else {
      addChat(state, `🗡️ Slayer Bounty: ${state.player.slayerTask.countRemaining}x ${state.player.slayerTask.monsterName} remaining.`, "#00E5FF");
    }
  }

  // Emberkin Ember Caves Wave Progress Hook
  if (state.zoneId === "ember_caves" && state.player.emberCave.active) {
    state.player.emberCave.killsThisWave++;
    if (state.player.emberCave.killsThisWave >= state.player.emberCave.totalKillsNeeded) {
      // Wave cleared!
      const currentWave = state.player.emberCave.wave;
      if (currentWave >= state.player.emberCave.totalWaves) {
        // Defeated Magmaw the Titan on Wave 10!
        addChat(state, "🏆 INCREDIBLE TRIUMPH! You conquered the Emberkin Ember Caves and defeated Magmaw the Titan!", "#FFD700");
        addToInventory(state.player, "ember_cape", 1);
        addToInventory(state.player, "ember_tokens", 8000);
        soundEngine.playQuestCompleteFanfare();
        state.player.emberCave.active = false;
        state.player.emberCave.wave = 0;
      } else {
        addChat(state, `🔥 Wave ${currentWave} Cleared! Preparing next wave...`, "#00FF80");
        state.player.emberCave.emberTokensEarned += currentWave * 50;
        addToInventory(state.player, "ember_tokens", currentWave * 50);
        soundEngine.playMinigameWave();
        setTimeout(() => {
          spawnEmberCavesWave(state, currentWave + 1);
        }, 1500);
      }
    }
  }

  // Drops: loot.ts tables (always + boss/legacy table + rare table +
  // riddle scrolls + affixed gear), announced by rarity in lootEngine.
  rollAndDropKillLoot(state, npc.type, npc.tileX, npc.tileY);
}

/** Items that are never lost on death because the story depends on them. */
export const QUEST_ITEMS = new Set([
  "ghostspeak_amulet",
  "golden_skull",
  "dragonscale_shield",
  "anti_dragon_shield",
  "top_quality_flour",
  "super_fresh_egg",
  "fresh_milk",
]);

export function handlePlayerDeath(state: GameState) {
  const player = state.player;
  // New players who die on Starter Isle respawn there with everything,
  // so they cannot be stranded on the mainland without finishing training.
  const onTutorial = state.zoneId === "starter_isle" && (player.tutorialStep ?? 0) < 7;
  soundEngine.playPlayerDeath();
  addChat(state, onTutorial ? "Oh dear, you have died! The Starter Isle Guide patches you up." : "Oh dear, you have died! Respawning in Brindle Plaza...", "#FF4444");
  player.hp = player.maxHp;
  player.prayer = player.maxPrayer;
  if (onTutorial) {
    player.tileX = state.zone.spawnTileX;
    player.tileY = state.zone.spawnTileY;
    state.path = [];
    state.combatTargetId = null;
    return;
  }
  // Keep quest items plus the 3 most valuable other stacks
  const items: { itemId: string; amount: number; value: number }[] = [];
  const kept: { itemId: string; amount: number }[] = [];
  for (const slot of player.inventory) {
    if (!slot) continue;
    if (QUEST_ITEMS.has(slot.itemId)) kept.push(slot);
    else items.push({ ...slot, value: getItem(slot.itemId).value });
  }
  // Death penalty (progression.ts DEATH_PENALTY): quest-critical items are
  // NEVER lost; the most valuable stacks are kept; the rest go to a
  // reclaimable gravestone (banker / Town Guard), plus any coin loss.
  const penalty = deathPenalty;
  const deathZone = state.zoneId;
  items.sort((a, b) => b.value - a.value);
  player.inventory = new Array(28).fill(null);
  for (const k of kept) addToInventory(player, k.itemId, k.amount);
  const keepCount = Math.min(penalty.keepItems, items.length);
  for (let i = 0; i < keepCount; i++) {
    addToInventory(player, items[i].itemId, items[i].amount);
  }
  const lostItems = items.slice(keepCount).map(i => ({ itemId: i.itemId, amount: i.amount }));
  if (lostItems.length > 0 && penalty.gravestone) {
    const prev = player.gravestone;
    const merged = [...(prev?.items ?? [])];
    for (const li of lostItems) {
      const ex = merged.find(m => m.itemId === li.itemId);
      if (ex) ex.amount += li.amount; else merged.push({ ...li });
    }
    player.gravestone = {
      items: merged, zoneId: deathZone, deaths: (prev?.deaths ?? 0) + 1,
      expiresAt: Date.now() + penalty.gravestoneMinutes * 60_000,
    };
    addChat(state, `🪦 You kept your ${keepCount} most valuable items, equipped gear, and all quest items. ${lostItems.length} stack${lostItems.length === 1 ? "" : "s"} rest${lostItems.length === 1 ? "s" : ""} under your gravestone in ${deathZone.replace(/_/g, " ")} for ${penalty.gravestoneMinutes} minutes — reclaim free there, or pay a fee at the Banker or Town Guard. No XP was lost.`, "#FF9800");
  } else if (lostItems.length > 0) {
    addChat(state, `You kept your ${keepCount} most valuable items and quest items. ${lostItems.length} other stack${lostItems.length === 1 ? " was" : "s were"} lost.`, "#FF9800");
  }
  // Teleport to safe mainland spawn
  changeZone(state, "brindle_mainland");
  player.tileX = state.zone.spawnTileX;
  player.tileY = state.zone.spawnTileY;
  state.path = [];
  state.combatTargetId = null;
}

/** Reclaim gravestone items for a fee (% of value, in coins). Save-safe. */
export function reclaimGravestone(state: GameState): boolean {
  const player = state.player;
  const grave = player.gravestone;
  if (!grave || grave.items.length === 0) {
    addChat(state, "🪦 You have no gravestone to reclaim.", "#AAA");
    return false;
  }
  if (grave.expiresAt && Date.now() > grave.expiresAt) {
    player.gravestone = null;
    addChat(state, "🪦 Your gravestone has crumbled — the unreclaimed items are lost.", "#FF4444");
    return false;
  }
  const value = grave.items.reduce((sum, i) => sum + getItem(i.itemId).value * i.amount, 0);
  const fee = state.zoneId === grave.zoneId ? 0 : deathReclaimFee(player);
  if (fee > 0 && countItem(player, "coins") < fee) {
    addChat(state, `🪦 Reclaiming your gravestone costs ${fee} coins — you cannot afford it yet. Your items stay safe under the stone.`, "#FF9800");
    return false;
  }
  if (fee > 0) removeFromInventory(player, "coins", fee);
  const remaining: { itemId: string; amount: number }[] = [];
  for (const item of grave.items) {
    if (!addToInventory(player, item.itemId, item.amount)) remaining.push(item);
  }
  player.gravestone = remaining.length > 0 ? { ...grave, items: remaining } : null;
  addChat(state, remaining.length > 0
    ? `🪦 Reclaimed what fit${fee ? ` (-${fee} coins)` : ""}. ${remaining.length} stack(s) remain under your gravestone — make room and return.`
    : `🪦 Gravestone reclaimed${fee ? ` (-${fee} coins)` : ""}. Everything is back in your pack.`, "#00FF80");
  return true;
}

export function changeZone(state: GameState, zoneId: string): boolean {
  const gate = canEnterZone(state, zoneId);
  if (!gate.ok) {
    addChat(state, gate.message, "#FF9800");
    return false;
  }
  if (gate.message) addChat(state, gate.message, "#FF9800"); // signposted gate
  const zone = getZone(zoneId);
  state.zoneId = zoneId;
  state.zone = zone;
  state.entities = spawnEntities(zone);
  state.groundItems = [];
  state.hitMarkers = [];
  state.dangerTiles = [];
  state.path = [];
  state.combatTargetId = null;
  state.skillingTargetId = null;
  state.player.tileX = zone.spawnTileX;
  state.player.tileY = zone.spawnTileY;
  addChat(state, `📍 Entered ${zone.name}`, "#FFD700");
  storyOnVisit(state, zoneId);
  return true;
}

export function pickupGroundItem(state: GameState, item: GroundItem) {
  const player = state.player;
  if (!addToInventory(player, item.itemId, item.qty)) {
    soundEngine.playError();
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  const affix = (item as any).affix;
  if (affix) {
    const slot = player.inventory.find(s => s?.itemId === item.itemId && !(s as any).affix);
    if (slot) (slot as any).affix = affix; // rolled instance data, save-safe JSON
  }
  recordCollection(state, item.itemId, (item as any).rarity);
  state.groundItems = state.groundItems.filter(g => g.id !== item.id);
  if (item.itemId === "coins") soundEngine.playCoinPickup(); else soundEngine.playPickup();
  addChat(state, `You picked up ${item.qty}x ${item.name}.`, "#FFD700");
}

export function equipItem(state: GameState, slotIndex: number) {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);
  if (!def.slot) return;
  // Check level requirement
  if (def.skillRequirement && def.levelRequirement) {
    const lvl = getSkillLevel(player, def.skillRequirement);
    if (lvl < def.levelRequirement) {
      addChat(state, `You need ${def.levelRequirement} ${def.skillRequirement} to equip this.`, "#FF4444");
      return;
    }
  }
  // Dragon equipment check for Embermaw's Fall quest
  if (slot.itemId.startsWith("dragon_") && !isQuestDone(player, "act2_fall_of_embermaw")) {
    addChat(state, "You must complete the 'Embermaw's Fall' quest to equip Dragon weaponry and plate armor!", "#FF4444");
    return;
  }
  // Swap (affix instances travel with their item)
  const currentEquipped = player.equipment[def.slot];
  const prevAffix = player.equipmentAffixes?.[def.slot];
  player.equipmentAffixes = player.equipmentAffixes ?? {};
  if ((slot as any).affix) player.equipmentAffixes[def.slot] = (slot as any).affix;
  else delete player.equipmentAffixes[def.slot];
  player.equipment[def.slot] = slot.itemId;
  player.inventory[slotIndex] = currentEquipped
    ? { itemId: currentEquipped, amount: 1, ...(prevAffix ? { affix: prevAffix } : {}) } as any
    : null;
  recalcCombatLevel(player);
}

export function unequipItem(state: GameState, slot: EquipmentSlot) {
  const player = state.player;
  const itemId = player.equipment[slot];
  if (!itemId) return;
  const emptyIdx = player.inventory.findIndex(s => s === null);
  if (emptyIdx === -1) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  const wornAffix = player.equipmentAffixes?.[slot];
  player.inventory[emptyIdx] = { itemId, amount: 1, ...(wornAffix ? { affix: wornAffix } : {}) } as any;
  if (player.equipmentAffixes) delete player.equipmentAffixes[slot];
  delete player.equipment[slot];
  recalcCombatLevel(player);
}

export function consumeItem(state: GameState, slotIndex: number) {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return;
  const def = getItem(slot.itemId);

  // Boss Follower Pets toggle
  if (def.isPet) {
    if (player.activePet === slot.itemId) {
      player.activePet = null;
      addChat(state, `🐾 You dismissed your follower pet.`, "#FFD700");
    } else {
      player.activePet = slot.itemId;
      addChat(state, `🐾 ${def.name} is now following you everywhere!`, "#FF33FF");
    }
    return;
  }

  if (slot.itemId.startsWith("riddle_scroll") || slot.itemId.startsWith("clue_scroll")) {
    openRiddleScroll(state, slot.itemId);
    return;
  }

  if (def.isSurpriseChest) {
    removeFromInventory(player, slot.itemId, 1);
    const loot = [
      "skywarden_godblade", "ancient_godblade", "voidlash_whip",
      "venomed_dragon_dagger", "dragon_scimitar", "bounty_tokens", "cooked_shark",
    ];
    const dropId = loot[Math.floor(Math.random() * loot.length)];
    addToInventory(player, dropId, dropId === "bounty_tokens" ? 500 : dropId === "cooked_shark" ? 100 : 1);
    addChat(state, `🎁 You opened ${def.name} and got ${getItem(dropId).name}!`, "#E040FB");
    return;
  }

  if (def.isConsumable) {
    if (def.healAmount) {
      player.hp = Math.min(player.maxHp, player.hp + def.healAmount);
      soundEngine.playEatFood();
      addChat(state, `You eat the ${def.name}. HP restored to ${player.hp}.`, "#4CAF50");
    }
    if (def.prayerRestore) {
      player.prayer = Math.min(player.maxPrayer, player.prayer + def.prayerRestore);
      soundEngine.playPotionDrink();
      addChat(state, `You drink the ${def.name}. Prayer restored to ${player.prayer}.`, "#00E5FF");
    }
    if (def.boostStat) {
      soundEngine.playPotionDrink();
      addChat(state, `✨ The potion surges through your veins! Your ${def.boostStat} stats are elevated.`, "#FFD700");
    }
    removeFromInventory(player, slot.itemId, 1);
  } else if (def.prayerXp) {
    addXp(player, "prayer", def.prayerXp);
    soundEngine.playPrayerSound();
    addChat(state, `You bury the ${def.name}.`, "#81C784");
    removeFromInventory(player, slot.itemId, 1);
  }
}

export function depositToBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  if (!removeFromInventory(player, itemId, amount)) return;
  player.bank[itemId] = (player.bank[itemId] ?? 0) + amount;
}

export function withdrawFromBank(state: GameState, itemId: string, amount: number) {
  const player = state.player;
  const have = player.bank[itemId] ?? 0;
  const take = Math.min(have, amount);
  if (take <= 0) return;
  if (!addToInventory(player, itemId, take)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  player.bank[itemId] = have - take;
  if (player.bank[itemId] <= 0) delete player.bank[itemId];
}

export function buyFromShop(state: GameState, itemId: string, price: number, amount: number = 1) {
  const player = state.player;
  const cost = price * amount;
  if (countItem(player, "coins") < cost) {
    addChat(state, "You don't have enough coins!", "#FF4444");
    return;
  }
  // Charge only if the goods fit, or the coins vanish into a full pack.
  if (!addToInventory(player, itemId, amount)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return;
  }
  removeFromInventory(player, "coins", cost);
  addChat(state, `You bought ${amount}x ${getItem(itemId).name} for ${cost} coins.`, "#FFD700");
}

export function sellToShop(state: GameState, itemId: string, amount: number = 1) {
  // Chase uniques, pets and affixed trophies are never shop-sellable:
  // selling at 60% of legacy value would inflate the coin economy.
  const def = getItem(itemId);
  if (isUniqueItem(itemId) || def.isPet) {
    addChat(state, `🏆 ${def.name} is a chase trophy — merchants won't buy it. It belongs in your collection.`, "#FFD700");
    return;
  }
  if (state.player.inventory.some(s2 => s2?.itemId === itemId && (s2 as any).affix)) {
    addChat(state, `✨ Your affixed ${def.name} is one of a kind — merchants won't buy it.`, "#FFD700");
    return;
  }
  const player = state.player;
  if (!removeFromInventory(player, itemId, amount)) return;
  const reward = Math.floor(getItem(itemId).value * 0.6) * amount;
  addToInventory(player, "coins", reward);
  addChat(state, `You sold ${amount}x ${getItem(itemId).name} for ${reward} coins.`, "#FFD700");
}

// === FARMING SKILL SYSTEM ===
export function plantSeed(state: GameState, patchId: string, seedId: string): boolean {
  const player = state.player;
  const patch = player.farmingPatches.find(p => p.id === patchId);
  if (!patch) return false;

  const seedDef = getItem(seedId);
  if (!seedDef.isSeed) {
    addChat(state, "That is not a plantable seed.", "#FF4444");
    return false;
  }

  const farmLevel = getSkillLevel(player, "farming");
  if (seedDef.levelRequirement && farmLevel < seedDef.levelRequirement) {
    addChat(state, `You need level ${seedDef.levelRequirement} Farming to plant ${seedDef.name}.`, "#FF4444");
    return false;
  }

  const hasDibber = player.inventory.some(s => s && s.itemId === "seed_dibber");
  if (!hasDibber) {
    addChat(state, "You need a Seed Dibber to plant seeds into the patch.", "#FF4444");
    return false;
  }

  if (!removeFromInventory(player, seedId, 1)) return false;

  patch.seedId = seedId;
  patch.stage = 1; // Seeded
  patch.plantedTick = state.tick;

  if (seedId === "moonleaf_seed") {
    patch.harvestItemId = "grimy_moonleaf";
    patch.harvestQty = Math.floor(Math.random() * 4) + 4; // 4-7 herbs
  } else if (seedId === "frogflax_seed") {
    patch.harvestItemId = "grimy_frogflax";
    patch.harvestQty = Math.floor(Math.random() * 5) + 5;
  } else if (seedId === "starwort_seed") {
    patch.harvestItemId = "grimy_starwort";
    patch.harvestQty = Math.floor(Math.random() * 4) + 3;
  } else if (seedId === "magic_seed") {
    patch.harvestItemId = "magic_logs";
    patch.harvestQty = Math.floor(Math.random() * 6) + 6;
  }

  addXp(player, "farming", seedDef.farmingXp ?? 25);
  soundEngine.playFarmingAction();
  addChat(state, `🌱 You planted the ${seedDef.name} into the fertile patch!`, "#4CAF50");
  return true;
}

export function harvestPatch(state: GameState, patchId: string): boolean {
  const player = state.player;
  const patch = player.farmingPatches.find(p => p.id === patchId);
  if (!patch || patch.stage < 3 || !patch.harvestItemId) {
    addChat(state, "This patch is not ready for harvest yet.", "#FF9800");
    return false;
  }

  const harvestDef = getItem(patch.harvestItemId);
  if (!addToInventory(player, patch.harvestItemId, patch.harvestQty)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }

  const xpGain = (harvestDef.herbalismXp ?? 15) * patch.harvestQty * 4;
  addXp(player, "farming", xpGain);
  soundEngine.playFarmingAction();
  addChat(state, `🌿 You harvested ${patch.harvestQty}x ${harvestDef.name} from the patch! (+${xpGain} Farming XP)`, "#00FF80");

  patch.stage = 0;
  patch.seedId = null;
  patch.harvestItemId = null;
  patch.harvestQty = 0;
  return true;
}

// === HERBALISM SKILL SYSTEM ===
/** One number that ranks gear. Attack and strength count double. */
function gearScore(def: ReturnType<typeof getItem>): number {
  const attack = (def.attackBonus ?? 0) + (def.attackSlash ?? 0) + (def.attackCrush ?? 0)
    + (def.attackStab ?? 0) + (def.attackRanged ?? 0) + (def.attackMagic ?? 0);
  const strength = (def.strengthBonus ?? 0) + (def.rangedStrengthBonus ?? 0);
  const defence = (def.defenceBonus ?? 0) + (def.defenceMelee ?? 0)
    + (def.defenceRanged ?? 0) + (def.defenceMagic ?? 0);
  return attack * 2 + strength * 2 + defence + (def.prayerBonus ?? 0);
}

/**
 * Equip the best item in the bag for every slot that has one. This is the
 * "Equip best" button every phone RPG needs: comparing stats on a small
 * screen is tiring. Returns how many slots changed.
 */
export function equipBestGear(state: GameState): number {
  const player = state.player;
  const slots = new Set<EquipmentSlot>();
  for (const stack of player.inventory) {
    if (!stack) continue;
    const def = getItem(stack.itemId);
    if (def.slot) slots.add(def.slot);
  }
  let changed = 0;
  for (const slotName of slots) {
    const currentId = player.equipment[slotName];
    let bestScore = currentId ? gearScore(getItem(currentId)) : -1;
    let bestId: string | null = null;
    for (const stack of player.inventory) {
      if (!stack) continue;
      const def = getItem(stack.itemId);
      if (def.slot !== slotName) continue;
      if (def.skillRequirement && def.levelRequirement && getSkillLevel(player, def.skillRequirement) < def.levelRequirement) continue;
      if (def.id.startsWith("dragon_") && !isQuestDone(player, "act2_fall_of_embermaw")) continue;
      const score = gearScore(def);
      if (score > bestScore) { bestScore = score; bestId = def.id; }
    }
    if (!bestId) continue;
    const index = player.inventory.findIndex(s => s && s.itemId === bestId);
    if (index >= 0) { equipItem(state, index); changed++; }
  }
  return changed;
}

/**
 * Eat the best plain food when health is below the given fraction. Potions
 * and stat brews are left for the player to choose. Returns true if eaten.
 */
export function eatBestFood(state: GameState, belowFraction = 0.5): boolean {
  const player = state.player;
  if (player.hp <= 0 || player.hp >= player.maxHp * belowFraction) return false;
  let bestIndex = -1;
  let bestHeal = 0;
  player.inventory.forEach((stack, i) => {
    if (!stack) return;
    const def = getItem(stack.itemId);
    if (!def.isConsumable || !def.healAmount) return;
    if (def.isPotion || def.boostStat) return;
    if (def.healAmount > bestHeal) { bestHeal = def.healAmount; bestIndex = i; }
  });
  if (bestIndex < 0) return false;
  consumeItem(state, bestIndex);
  return true;
}

export function cleanHerb(state: GameState, slotIndex: number): boolean {
  const player = state.player;
  const slot = player.inventory[slotIndex];
  if (!slot) return false;

  const recipe = HERBALISM_RECIPES.find(r => r.herbId === slot.itemId && r.secondaryId === "");
  if (!recipe) return false;

  const herbLvl = getSkillLevel(player, "herbalism");
  if (herbLvl < recipe.levelReq) {
    addChat(state, `You need level ${recipe.levelReq} Herbalism to clean this herb.`, "#FF4444");
    return false;
  }

  removeFromInventory(player, slot.itemId, 1);
  addToInventory(player, recipe.resultId, 1);
  addXp(player, "herbalism", recipe.xp);
  soundEngine.playSkillSound("Herbalism");
  addChat(state, `🍃 You cleaned the herb into a ${getItem(recipe.resultId).name}. (+${recipe.xp} Herbalism XP)`, "#4CAF50");
  return true;
}

export function mixPotion(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = HERBALISM_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;

  const herbLvl = getSkillLevel(player, "herbalism");
  if (herbLvl < recipe.levelReq) {
    addChat(state, `You need level ${recipe.levelReq} Herbalism to brew ${recipe.name}.`, "#FF4444");
    return false;
  }

  if (countItem(player, recipe.herbId) < 1 || (recipe.secondaryId && countItem(player, recipe.secondaryId) < 1)) {
    addChat(state, `Missing ingredients for ${recipe.name}! Need ${getItem(recipe.herbId).name} and ${getItem(recipe.secondaryId).name}.`, "#FF4444");
    return false;
  }

  removeFromInventory(player, recipe.herbId, 1);
  if (recipe.secondaryId) removeFromInventory(player, recipe.secondaryId, 1);
  addToInventory(player, recipe.resultId, 1);
  addXp(player, "herbalism", recipe.xp);
  soundEngine.playSkillSound("Herbalism");
  addChat(state, `⚗️ You carefully brewed a ${recipe.name}! (+${recipe.xp} Herbalism XP)`, "#00E5FF");
  return true;
}

// === SLAYER MASTER & BOUNTIES ===
export function assignSlayerTask(state: GameState): SlayerTask {
  const player = state.player;
  const cbLvl = player.combatLevel;
  const eligible = SLAYER_BOUNTY_OPTIONS.filter(o => cbLvl >= o.minLevel);
  const choice = eligible[Math.floor(Math.random() * eligible.length)];
  const count = Math.floor(Math.random() * (choice.maxCount - choice.minCount + 1)) + choice.minCount;

  const task: SlayerTask = {
    monsterType: choice.monsterType,
    monsterName: choice.monsterName,
    countRemaining: count,
    totalCount: count,
    xpReward: choice.xpPerKill * count * 2,
    pointsReward: choice.points,
  };

  player.slayerTask = task;
  soundEngine.playQuestCompleteFanfare();
  addChat(state, `🗡️ Slayer Master Vannor assigned: Slay ${count}x ${choice.monsterName}!`, "#FFD700");
  return task;
}

export function cancelSlayerTask(state: GameState): boolean {
  const player = state.player;
  if (!player.slayerTask) return false;
  if (player.slayerPoints < 30) {
    addChat(state, "You need 30 Slayer Points to cancel an active Slayer task!", "#FF4444");
    return false;
  }
  player.slayerPoints -= 30;
  player.slayerTask = null;
  addChat(state, "Slayer Task cancelled. (Cost: 30 Slayer Points)", "#FF9800");
  return true;
}

export function buySlayerReward(state: GameState, itemId: string, costPoints: number): boolean {
  const player = state.player;
  if (player.slayerPoints < costPoints) {
    addChat(state, `You need ${costPoints} Slayer Points for this item! (You have ${player.slayerPoints})`, "#FF4444");
    return false;
  }
  if (!addToInventory(player, itemId, 1)) {
    addChat(state, "Your inventory is full!", "#FF4444");
    return false;
  }
  player.slayerPoints -= costPoints;
  addChat(state, `🏆 Unlocked Slayer Reward: ${getItem(itemId).name} for ${costPoints} Slayer Points!`, "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  return true;
}

// (renamed for originality; see POLICY notes)
export function startEmberCaves(state: GameState) {
  if (!changeZone(state, "ember_caves")) return;
  state.player.emberCave = {
    active: true,
    wave: 1,
    totalWaves: 10,
    killsThisWave: 0,
    totalKillsNeeded: 1,
    emberTokensEarned: 0,
  };
  addChat(state, "🔥 Emberkin Ember Caves Survival Begins! Wave 1 incoming!", "#FF5722");
  soundEngine.playMinigameWave();
  spawnEmberCavesWave(state, 1);
}

export function spawnEmberCavesWave(state: GameState, wave: number) {
  if (state.zoneId !== "ember_caves") return;
  state.player.emberCave.wave = wave;
  state.player.emberCave.killsThisWave = 0;
  // Story waves (Act 3) count the highest wave reached.
  storyOnWave(state, wave);

  // Clear previous wave combat entities except master and portals
  state.entities = state.entities.filter(e => !e.isCombatNpc);

  const newEntities: WorldEntity[] = [];

  if (wave === 1) {
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 9, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 2) {
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 9, 9));
    newEntities.push(createWaveEntity("ember_bat_2", "ember_bat", "Ember Bat", "🦇", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 3) {
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 13, 10));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 4) {
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 9, 10));
    newEntities.push(createWaveEntity("ember_bat_1", "ember_bat", "Ember Bat", "🦇", 17, 10));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 5) {
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 6) {
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 9, 9));
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 7) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
  } else if (wave === 8) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 9, 9));
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 17, 9));
    state.player.emberCave.totalKillsNeeded = 2;
  } else if (wave === 9) {
    newEntities.push(createWaveEntity("molten_healer_1", "molten_healer", "Molten Healer", "👹", 8, 8));
    newEntities.push(createWaveEntity("ember_ranger_1", "ember_ranger", "Emberkin Ranger", "🏹", 18, 8));
    newEntities.push(createWaveEntity("ember_slug_1", "ember_slug", "Ember Slug", "🔥", 13, 9));
    state.player.emberCave.totalKillsNeeded = 3;
  } else if (wave === 10) {
    // FINAL WAVE: MAGMAW!
    newEntities.push(createWaveEntity("boss_magmaw_1", "boss_magmaw", "Magmaw the Titan", "🌋", 13, 9));
    state.player.emberCave.totalKillsNeeded = 1;
    addChat(state, "🌋 FINAL WAVE: MAGMAW HAS RISEN! Prepare for devastating attacks!", "#FF1744");
    soundEngine.playBossRoar();
  }

  state.entities.push(...newEntities);
  addChat(state, `⚔️ WAVE ${wave}/${state.player.emberCave.totalWaves}: Slay all enemies to proceed!`, "#FFD700");
}

function createWaveEntity(id: string, npcId: string, name: string, emoji: string, tileX: number, tileY: number): WorldEntity {
  const conf = COMBAT_NPCS[npcId];
  return {
    id,
    name,
    emoji,
    tileX,
    tileY,
    type: npcId,
    examineText: conf?.examineText ?? "A Ember Caves enemy.",
    combatLevel: conf?.combatLevel ?? 50,
    currentHp: conf?.hp ?? 50,
    maxHp: conf?.hp ?? 50,
    attackSpeed: conf?.attackSpeed ?? 4,
    maxHit: conf?.maxHit ?? 10,
    attackLevel: conf?.attackLevel ?? 50,
    strengthLevel: conf?.strengthLevel ?? 50,
    defenceLevel: conf?.defenceLevel ?? 50,
    npcId,
    aggressive: true,
    aggroRange: 8,
    wanderRange: 2,
    respawnTicks: 9999,
    spawnTileX: tileX,
    spawnTileY: tileY,
    isDead: false,
    deadTicks: 0,
    isResource: false,
    isCombatNpc: true,
    isInteractiveObject: false,
    isNpc: false,
    isBlocked: false,
    depleted: false,
    depletedTicks: 0,
    attackStyle: conf?.attackStyle ?? "MELEE",
    chatterLines: [],
    isBoss: conf?.isBoss ?? false,
    frozenTicks: 0,
  };
}

export function exitEmberCaves(state: GameState) {
  state.player.emberCave.active = false;
  state.player.emberCave.wave = 0;
  changeZone(state, "brindle_mainland");
  addChat(state, "You returned safely to Brindle village from the Ember Caves.", "#00FF80");
}

export function buyFromEmberTokenShop(state: GameState, itemId: string, ember_tokensCost: number): boolean {
  const player = state.player;
  if (countItem(player, "ember_tokens") < ember_tokensCost) {
    addChat(state, `You need ${ember_tokensCost} Ember Tokens! You have ${countItem(player, "ember_tokens")}.`, "#FF4444");
    return false;
  }
  if (!removeFromInventory(player, "ember_tokens", ember_tokensCost)) return false;
  addToInventory(player, itemId, 1);
  addChat(state, `🌋 Traded ${ember_tokensCost} Ember Tokens for ${getItem(itemId).name}!`, "#FFD700");
  soundEngine.playQuestCompleteFanfare();
  return true;
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function buildHouseRoom(state: GameState, roomType: HouseRoomType, gridX: number, gridY: number): boolean {
  const player = state.player;
  const conLevel = getSkillLevel(player, "construction");

  const roomCosts: Record<HouseRoomType, { gold: number; conLvl: number; name: string }> = {
    GARDEN: { gold: 1000, conLvl: 1, name: "Formal Garden" },
    PARLOUR: { gold: 5000, conLvl: 1, name: "Parlour" },
    WORKSHOP: { gold: 10000, conLvl: 15, name: "Workshop" },
    MENAGERIE: { gold: 30000, conLvl: 37, name: "Pet Menagerie" },
    CHAPEL: { gold: 50000, conLvl: 45, name: "Chapel" },
    PORTAL_CHAMBER: { gold: 100000, conLvl: 50, name: "Portal Chamber" },
  };

  const req = roomCosts[roomType];
  if (conLevel < req.conLvl) {
    addChat(state, `🔨 Requires Level ${req.conLvl} Construction to build a ${req.name}!`, "#FF4444");
    return false;
  }
  if (countItem(player, "coins") < req.gold) {
    addChat(state, `Requires ${req.gold.toLocaleString()} Coins to build a ${req.name}!`, "#FF4444");
    return false;
  }

  // Deduct gold
  removeFromInventory(player, "coins", req.gold);
  const roomId = `room_${roomType.toLowerCase()}_${Date.now()}`;
  player.house.rooms.push({
    id: roomId,
    type: roomType,
    name: req.name,
    gridX,
    gridY,
    furniture: {},
  });

  addXp(player, "construction", req.conLvl * 65);
  soundEngine.playConstructionHammer();
  addChat(state, `🏠 Built a new ${req.name} room in your estate!`, "#00FF80");
  return true;
}

export function buildFurniture(state: GameState, recipeId: string): boolean {
  const player = state.player;
  const recipe = FURNITURE_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;

  const conLvl = getSkillLevel(player, "construction");
  if (conLvl < recipe.levelReq) {
    addChat(state, `Requires Level ${recipe.levelReq} Construction to build ${recipe.name}!`, "#FF4444");
    return false;
  }

  if (countItem(player, "saw") <= 0) {
    addChat(state, "You need a Saw in your inventory to construct furniture!", "#FF4444");
    return false;
  }
  if (countItem(player, "hammer") <= 0) {
    addChat(state, "You need a Hammer in your inventory to construct furniture!", "#FF4444");
    return false;
  }

  // Check materials
  for (const mat of recipe.materials) {
    if (countItem(player, mat.itemId) < mat.qty) {
      addChat(state, `Requires ${mat.qty}x ${getItem(mat.itemId).name} to build this!`, "#FF4444");
      return false;
    }
  }

  // Consume materials
  for (const mat of recipe.materials) {
    removeFromInventory(player, mat.itemId, mat.qty);
  }

  // Find target room to attach furniture
  const targetRoom = player.house.rooms.find(r => r.type === recipe.roomType) ?? player.house.rooms[0];
  if (targetRoom) {
    targetRoom.furniture[recipe.slotName] = recipe.id;
  }

  addXp(player, "construction", recipe.xp);
  soundEngine.playConstructionHammer();
  addChat(state, `🔨 Built ${recipe.name}! (+${recipe.xp} Construction XP)`, "#00FF80");
  return true;
}

export function offerBonesAtCottageAltar(state: GameState, boneItemId: string): boolean {
  const player = state.player;
  const boneDef = getItem(boneItemId);
  if (!boneDef.prayerXp) {
    addChat(state, "You can only offer bones at the sacred Chapel Altar.", "#FF4444");
    return false;
  }

  // Determine bonus from built altar
  const hasGilded = player.house.rooms.some(r => Object.values(r.furniture).includes("gilded_altar"));
  const multiplier = hasGilded ? 3.5 : 2.5;

  if (!removeFromInventory(player, boneItemId, 1)) return false;
  const bonusXp = Math.floor(boneDef.prayerXp * multiplier);
  addXp(player, "prayer", bonusXp);
  player.prayer = player.maxPrayer;
  soundEngine.playSkillSound("Prayer");
  addChat(state, `✨ The gods are pleased with your offering! (+${bonusXp} Prayer XP, Multiplier: x${multiplier})`, "#00E5FF");
  return true;
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function startRaid(state: GameState) {
  state.player.raidState = {
    active: true,
    currentRoom: 1, // 1: Ferron, 2: Mossasaur, 3: Great Ulm
    raidPoints: 0,
    bossHp: COMBAT_NPCS.boss_tekton.hp,
    bossMaxHp: COMBAT_NPCS.boss_tekton.hp,
    ulmPhase: 1,
    ulmLeftHandHp: 300,
    ulmRightHandHp: 300,
    deaths: 0,
    completed: false,
  };

  if (!changeZone(state, "chambers_of_the_deep")) { state.player.raidState = null; return; }
  soundEngine.startBackgroundMusic("DeepChambers");
  soundEngine.playBossRoar();
  addChat(state, "⚔️ EXPEDITION BEGUN: Chambers of the Deep! Defeat Ferron, Mossasaur, and the Great Ulm!", "#FFD700");
}

export function progressRaid(state: GameState) {
  const raid = state.player.raidState;
  if (!raid || !raid.active) return;

  if (raid.currentRoom === 1) {
    // Ferron defeated -> Move to Room 2 (Mossasaur)
    raid.currentRoom = 2;
    raid.bossHp = COMBAT_NPCS.boss_mutadile.hp;
    raid.bossMaxHp = COMBAT_NPCS.boss_mutadile.hp;
    raid.raidPoints += 7500;
    addChat(state, "🏆 Ferron has fallen! Chamber 2 unlocked: Mossasaur & Tree of Life!", "#00FF80");
    soundEngine.playLevelUpJingle();
  } else if (raid.currentRoom === 2) {
    // Mossasaur defeated -> Move to Room 3 (The Great Ulm)
    raid.currentRoom = 3;
    raid.bossHp = COMBAT_NPCS.boss_ulm.hp;
    raid.bossMaxHp = COMBAT_NPCS.boss_ulm.hp;
    raid.raidPoints += 12000;
    addChat(state, "🐉 Mossasaur defeated! FINAL CHAMBER: THE GREAT ULM EMERGES!", "#FF1744");
    soundEngine.playBossRoar();
  } else if (raid.currentRoom === 3) {
    // Great Ulm defeated!
    finishRaidAndReward(state);
  }
}

export function finishRaidAndReward(state: GameState) {
  const raid = state.player.raidState;
  if (!raid) return;

  raid.completed = true;
  raid.raidPoints += 25000;
  addChat(state, "🎉 CONGRATULATIONS! You have conquered the Chambers of the Deep!", "#FFD700");
  soundEngine.playQuestCompleteFanfare();

  // Determine rewards based on raid points
  const points = raid.raidPoints;
  addToInventory(state.player, "coins", Math.min(250000, points * 5));

  const roll = Math.random();
  if (roll < 0.12) {
    addToInventory(state.player, "warpwood_bow", 1);
    addChat(state, "🌟 MYTHIC UNIQUE DROP: Warpwood Bow!", "#E040FB");
  } else if (roll < 0.25) {
    addToInventory(state.player, "primordial_maul", 1);
    addChat(state, "🌟 MYTHIC UNIQUE DROP: Primordial Maul!", "#E040FB");
  } else if (roll < 0.40) {
    addToInventory(state.player, "starwoven_robe_top", 1);
    addChat(state, "🌟 UNIQUE DROP: Starwoven Robe Top!", "#00E5FF");
  } else if (roll < 0.55) {
    addToInventory(state.player, "swift_prayer_scroll", 1);
    addChat(state, "📜 UNIQUE DROP: Swift Prayer Scroll (Keeneye)!", "#FFD700");
  } else {
    addToInventory(state.player, "dawnlight_brew_4", 5);
    addToInventory(state.player, "super_combat_potion", 3);
    addChat(state, "🎁 Rewards: Supplies and Coins added to your inventory.", "#4CAF50");
  }

  if (Math.random() < 0.15) {
    addToInventory(state.player, "pet_ulmlet", 1);
    addChat(state, "🐉 YOU HAVE A FUNNY FEELING LIKE YOU'RE BEING FOLLOWED! (Pet Ulmlet)", "#E040FB");
  }
}

// ============================================================================
// 3. TREASURE RIDDLES
// ============================================================================

export function openRiddleScroll(state: GameState, itemId: string) {
  const player = state.player;
  const tier: "EASY" | "MEDIUM" | "HARD" | "MASTER" =
    itemId.includes("master") ? "MASTER" :
    itemId.includes("hard") ? "HARD" :
    itemId.includes("medium") ? "MEDIUM" : "EASY";

  const pool = RIDDLE_STEPS_DATABASE[tier] ?? RIDDLE_STEPS_DATABASE.EASY;
  const step = pool[Math.floor(Math.random() * pool.length)];

  player.activeRiddle = {
    itemId,
    tier,
    stepNumber: 1,
    totalSteps: tier === "EASY" ? 2 : tier === "MEDIUM" ? 3 : tier === "HARD" ? 4 : 5,
    currentStep: step,
  };

  addChat(state, `📜 Riddle Opened (${tier}): "${riddleTextOf(step)}"`, "#FFD700");
}

/** Search radius for a clue step: the tile itself and the ring around it. */
export const CLUE_TARGET_RANGE = 2;

/**
 * True when the player stands at the active riddle step's target.
 *
 * Entity steps need the entity itself: a riddle that names an NPC used to be
 * solvable from any tile of its zone. Coordinate steps keep the two-tile
 * search radius, and a step with no target only needs the right zone.
 */
export function isAtClueTarget(state: GameState, step?: Partial<RiddleStep> | null): boolean {
  if (!step) return false;
  if (step.targetZone && step.targetZone !== state.zoneId) return false;

  if (step.targetEntityId) {
    const target = state.entities.find(e => e.id === step.targetEntityId && !e.isDead);
    if (!target) return false;
    return dist(state.player.tileX, state.player.tileY, target.tileX, target.tileY) <= CLUE_TARGET_RANGE;
  }

  const hasX = typeof step.targetX === "number";
  const hasY = typeof step.targetY === "number";
  if (hasX && Math.abs(state.player.tileX - (step.targetX as number)) > CLUE_TARGET_RANGE) return false;
  if (hasY && Math.abs(state.player.tileY - (step.targetY as number)) > CLUE_TARGET_RANGE) return false;
  return true;
}

/**
 * The clue data spells this field `clueText`; the RiddleStep type calls it
 * `riddleText`. Read both so a riddle always shows its text.
 */
export function riddleTextOf(step?: Partial<RiddleStep> | null): string {
  const s = step as (Partial<RiddleStep> & { clueText?: string }) | null | undefined;
  return s?.riddleText ?? s?.clueText ?? "";
}

export function solveRiddleStep(state: GameState): boolean {
  const player = state.player;
  const clue = player.activeRiddle;
  if (!clue) return false;

  // Same rule as the dialog: no step from across the zone.
  if (!isAtClueTarget(state, clue.currentStep)) {
    addChat(state, "You search the area, but find nothing of interest here. Check the riddle hint!", "#FF9800");
    return false;
  }

  soundEngine.playRiddleCompletion();
  if (clue.stepNumber >= clue.totalSteps) {
    // Completed full riddle scroll -> Award Reward Casket!
    removeFromInventory(player, clue.itemId, 1);
    const casketId = `reward_casket_${clue.tier.toLowerCase()}`;
    addToInventory(player, casketId, 1);
    player.activeRiddle = null;
    addChat(state, `🎉 Clue Trail Complete! You received a ${getItem(casketId).name}!`, "#00FF80");
    soundEngine.playQuestCompleteFanfare();
    return true;
  } else {
    // Advance to next step
    clue.stepNumber++;
    const pool = RIDDLE_STEPS_DATABASE[clue.tier] ?? RIDDLE_STEPS_DATABASE.EASY;
    clue.currentStep = pool[Math.floor(Math.random() * pool.length)];
    addChat(state, `📜 Riddle Step ${clue.stepNumber}/${clue.totalSteps}: "${riddleTextOf(clue.currentStep)}"`, "#00E5FF");
    return true;
  }
}

export function openRewardCasket(state: GameState, casketId: string) {
  const player = state.player;
  if (!removeFromInventory(player, casketId, 1)) return;

  soundEngine.playQuestCompleteFanfare();
  const tier = casketId.replace("reward_casket_", "").toUpperCase();

  const goldReward = tier === "EASY" ? 5000 : tier === "MEDIUM" ? 25000 : tier === "HARD" ? 100000 : 500000;
  addToInventory(player, "coins", goldReward);

  const roll = Math.random();
  if (tier === "MEDIUM" && roll < 0.25) {
    addToInventory(player, "trailblazer_boots", 1);
    addChat(state, "🥾 INCREDIBLE LUCK! You pulled Trailblazer Boots from the Medium Casket!", "#E040FB");
  } else if (tier === "HARD" && roll < 0.2) {
    addToInventory(player, "dawnlight_rune_plate", 1);
    addChat(state, "🛡️ Unique Reward: Dawnlight Rune Plate Armor!", "#00E5FF");
  } else if (tier === "MASTER" && roll < 0.15) {
    addToInventory(player, "first_age_plate_armor", 1);
    addChat(state, "🥋 FIRST AGE RELIC DROP: First Age Plate Armor!", "#E040FB");
  } else if (tier === "MASTER" && roll < 0.3) {
    addToInventory(player, "first_age_bow", 1);
    addChat(state, "🏹 FIRST AGE RELIC DROP: First Age Bow!", "#E040FB");
  } else {
    addToInventory(player, "cooked_shark", 15);
    addToInventory(player, "prayer_potion_4", 3);
    addChat(state, `🎁 Casket opened: +${goldReward.toLocaleString()} Coins, Sharks & Prayer Potions!`, "#4CAF50");
  }
}

// ============================================================================
// 4. ROOFTOP AGILITY & MARKS OF GRACE
// ============================================================================

// Action locks cap repeatable XP fountains near the progression design
// rates (~9-12k XP/hr): agility lap 175 XP per >=60s, pickpocket scaled
// by award. Locks are tick-based (600ms ticks) and transient.
export const AGILITY_OBSTACLE_COOLDOWN_TICKS = 25; // 15s/obstacle, 60s/lap
export function pickpocketCooldownTicks(xpAward: number): number {
  // ~12k XP/hr ceiling: award / (cooldown * 0.6s) * 3600 <= 12000
  return Math.max(8, Math.ceil(xpAward / 2));
}

export function doAgilityObstacle(state: GameState, obstacleId: string): boolean {
  const player = state.player;
  const obs = BRINDLE_AGILITY_OBSTACLES.find(o => o.id === obstacleId);
  if (!obs) return false;
  const lockUntil = (player as any).agilityLockUntilTick ?? 0;
  if (state.tick < lockUntil) {
    addChat(state, `🏃 Catch your breath — next obstacle in ${Math.ceil((lockUntil - state.tick) * 0.6)}s.`, "#AAA");
    return false;
  }

  const agiLvl = getSkillLevel(player, "agility");
  if (agiLvl < obs.levelReq) {
    addChat(state, `Requires Level ${obs.levelReq} Agility to traverse this obstacle!`, "#FF4444");
    return false;
  }

  (player as any).agilityLockUntilTick = state.tick + AGILITY_OBSTACLE_COOLDOWN_TICKS;
  player.tileX = obs.endX;
  player.tileY = obs.endY;
  addXp(player, "agility", obs.xpAward);
  soundEngine.playAgilityJump();
  addChat(state, `🏃 ${obs.actionText}! (+${obs.xpAward} Agility XP)`, "#81D4FA");

  if (obs.lapFinish) {
    completeAgilityLap(state);
  }
  return true;
}

export function completeAgilityLap(state: GameState) {
  const player = state.player;
  player.agilityLapCount = (player.agilityLapCount ?? 0) + 1;
  addXp(player, "agility", 75);

  // Rooftop Token drop chance
  if (Math.random() < 0.65) {
    addToInventory(player, "rooftop_token", 1);
    player.rooftopTokens = (player.rooftopTokens ?? 0) + 1;
    addChat(state, "🌟 You spotted a Rooftop Token on the rooftop tiles!", "#FFD700");
  }

  soundEngine.playLevelUpJingle();
  addChat(state, `🏁 Rooftop Lap Complete! (Total Laps: ${player.agilityLapCount})`, "#00FF80");
}

// ============================================================================
// (renamed for originality; see POLICY notes)
// ============================================================================

export function crossEmberwildsBoundary(state: GameState) {
  if (state.zoneId === "deep_emberwilds") {
    changeZone(state, "brindle_mainland");
    state.player.inEmberwilds = false;
    state.player.emberwildsLevel = 0;
    addChat(state, "🛡️ You crossed back over the ditch into the safety of Brindle Mainland.", "#00FF80");
  } else {
    if (!changeZone(state, "deep_emberwilds")) return;
    state.player.inEmberwilds = true;
    state.player.emberwildsLevel = 45;
    state.player.isMarked = true;
    state.player.markedTicks = 500;
    soundEngine.playEmberwildsAlarm();
    addChat(state, "⚠️ WARNING: You have entered Deep Emberwilds (Level 45+)! You are now MARKED by the Emberwilds.", "#FF1744");
  }
}

// ============================================================================
// 6. PET MENAGERIE & COMPANIONS
// ============================================================================

export function summonPet(state: GameState, petId: string) {
  const player = state.player;
  if (player.activePet === petId) {
    player.activePet = null;
    addChat(state, `Dismissed your follower companion.`, "#AAA");
  } else {
    player.activePet = petId;
    const pet = PETS_DATABASE[petId] ?? { name: "Pet Companion", emoji: "🐾" };
    soundEngine.playPetTrick();
    addChat(state, `🐾 Summoned ${pet.emoji} ${pet.name} to follow your footsteps!`, "#00E5FF");
  }
}

export function interactPet(state: GameState, action: "trick" | "feed" | "dialogue"): void {
  const player = state.player;
  if (!player.activePet) {
    addChat(state, "You do not currently have an active follower pet summoned!", "#FF4444");
    return;
  }

  const pet = PETS_DATABASE[player.activePet] ?? { name: "Companion", emoji: "🐾", dialogue: "*Blinks happily!*", trick: "Does a joyful spin!" };

  if (action === "trick") {
    soundEngine.playPetTrick();
    addChat(state, `${pet.emoji} ${pet.name}: ${pet.trick}`, "#FFD700");
  } else if (action === "feed") {
    if (countItem(player, "pet_treat") > 0) {
      removeFromInventory(player, "pet_treat", 1);
      soundEngine.playPetTrick();
      addChat(state, `🍖 You fed a delicious treat to ${pet.name}! ${pet.name} is energized!`, "#00FF80");
    } else {
      addChat(state, `Feed requires a Gourmet Pet Treat. ${pet.name} nudges your bag hungrily.`, "#FF9800");
    }
  } else {
    addChat(state, `${pet.emoji} ${pet.name}: "${pet.dialogue}"`, "#00E5FF");
  }
}

// ============================================================================
// New systems: Treasure Album, Battle Honours, Embermaw quest, Market, Guild
// ============================================================================

export function addToCollectionLog(state: GameState, itemId: string, qty: number = 1): void {
  const log = state.player.treasureAlbum;
  const oldVal = log[itemId] ?? 0;
  log[itemId] = oldVal + qty;
  if (oldVal === 0) {
    const item = getItem(itemId);
    soundEngine.playLevelUpJingle();
    addChat(state, `📖 TREASURE ALBUM UNLOCKED: New Item ${item.iconEmoji} ${item.name}!`, "#FFD700");
  }
}

export function recordNpcKill(state: GameState, npcId: string): void {
  const ca = state.player.battleHonours;
  ca.kc[npcId] = (ca.kc[npcId] ?? 0) + 1;
  const currentKc = ca.kc[npcId];

  // Check Battle Honours for this NPC
  BATTLE_HONOURS.forEach(task => {
    if (task.targetNpcId === npcId && task.reqKc && currentKc >= task.reqKc) {
      if (!ca.completedTasks.includes(task.id)) {
        ca.completedTasks.push(task.id);
        soundEngine.playLevelUpJingle();
        addChat(state, `🏆 COMBAT ACHIEVEMENT COMPLETED [${task.tier}]: ${task.name}! (+${task.points} Points)`, "#00FF80");
        addToInventory(state.player, "combat_hilt", 1);
      }
    }
  });
}

export function createMarketOffer(state: GameState, itemId: string, pricePerItem: number, qty: number, isBuyOffer: boolean): boolean {
  const player = state.player;
  if (isBuyOffer) {
    const totalCost = pricePerItem * qty;
    if (countItem(player, "coins") < totalCost) {
      addChat(state, `You need ${totalCost} Coins to create this buy offer!`, "#FF4444");
      return false;
    }
    removeFromInventory(player, "coins", totalCost);
  } else {
    if (countItem(player, itemId) < qty) {
      addChat(state, `You do not have ${qty} of this item in inventory!`, "#FF4444");
      return false;
    }
    removeFromInventory(player, itemId, qty);
  }

  const offer: GrandMarketOffer = {
    id: "ge_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    itemId,
    itemName: getItem(itemId).name,
    pricePerItem,
    totalQty: qty,
    fulfilledQty: qty, // GE instant market fulfillment
    isBuyOffer,
    isCompleted: true,
    timestamp: Date.now(),
  };

  player.marketOffers.push(offer);

  if (isBuyOffer) {
    addToInventory(player, itemId, qty);
    addChat(state, `⚖️ MARKET BUY FILLED BY MERCHANTS: Received ${qty}x ${offer.itemName}!`, "#00FF80");
  } else {
    addToInventory(player, "coins", pricePerItem * qty);
    addChat(state, `⚖️ MARKET SELL FILLED BY MERCHANTS: Sold ${qty}x ${offer.itemName} for ${pricePerItem * qty} Coins!`, "#00FF80");
  }
  soundEngine.playLevelUpJingle();
  return true;
}

export function createGuild(state: GameState, guildName: string, bannerEmoji: string): boolean {
  const player = state.player;
  if (countItem(player, "guild_charter") < 1) {
    addChat(state, "You need a Guild Charter Scroll from the Guild Registrar to establish a guild!", "#FF4444");
    return false;
  }
  removeFromInventory(player, "guild_charter", 1);
  player.guild = {
    name: guildName,
    bannerEmoji,
    rank: "Owner",
    memberCount: 1,
    guildBank: [],
  };
  soundEngine.playLevelUpJingle();
  addChat(state, `🚩 GUILD FOUNDED: Welcome, leader of [${guildName}]! Entrance to Guild Hall unlocked!`, "#00FF80");
  return true;
}

export function pickpocketTarget(state: GameState, targetId: string): void {
  const player = state.player;
  const target = THIEVING_TARGETS.find(t => t.id === targetId) ?? THIEVING_TARGETS[0];
  const lockUntil = (player as any).pickpocketLockUntilTick ?? 0;
  if (state.tick < lockUntil) {
    addChat(state, `🗡️ Too soon — the crowd is watching. Wait ${Math.ceil((lockUntil - state.tick) * 0.6)}s.`, "#AAA");
    return;
  }
  (player as any).pickpocketLockUntilTick = state.tick + pickpocketCooldownTicks(target.xpAward);
  const thievingLvl = getSkillLevel(player, "thieving");

  if (thievingLvl < target.reqLevel) {
    addChat(state, `Requires Level ${target.reqLevel} Thieving to pickpocket ${target.name}!`, "#FF4444");
    return;
  }

  const success = Math.random() < Math.min(0.95, 0.4 + (thievingLvl - target.reqLevel) * 0.02);
  if (success) {
    target.lootTable.forEach(l => {
      if (Math.random() <= l.chance) {
        const qty = Math.floor(Math.random() * (l.qtyMax - l.qtyMin + 1)) + l.qtyMin;
        addToInventory(player, l.itemId, qty);
        addToCollectionLog(state, l.itemId, qty);
      }
    });
    addXp(player, "thieving", target.xpAward);
    soundEngine.playLevelUpJingle();
    addChat(state, `🗡️ Pickpocketed ${target.name}! (+${target.xpAward} Thieving XP)`, "#00FF80");
  } else {
    addHitMarker(state, target.failDamage, player.tileX, player.tileY);
    player.hp = Math.max(0, player.hp - target.failDamage);
    addChat(state, `💥 You failed to pickpocket ${target.name} and took ${target.failDamage} damage!`, "#FF1744");
  }
}

export function openCryptChest(state: GameState): void {
  const player = state.player;
  const bs = player.cryptState;
  bs.chestsLooted++;
  const rewards = ["durgans_greataxe", "durgans_helm", "durgans_plate_armor", "durgans_plate_leggings", "garrans_warspear", "death_rune", "blood_rune", "coins"];
  const reward = rewards[Math.floor(Math.random() * rewards.length)];
  const qty = reward.includes("rune") ? 100 : reward === "coins" ? 50000 : 1;

  addToInventory(player, reward, qty);
  addToCollectionLog(state, reward, qty);
  soundEngine.playLevelUpJingle();
  addChat(state, `⚰️ CRYPT CHEST OPENED: Received ${qty}x ${getItem(reward).name}! (Chests Looted: ${bs.chestsLooted})`, "#00FF80");
}

export function finishThornsRaid(state: GameState): void {
  const player = state.player;
  const rewards = ["scythe_of_thorne", "sanguine_staff", "ember_defender", "coins"];
  const reward = rewards[Math.floor(Math.random() * rewards.length)];
  const qty = reward === "coins" ? 250000 : 1;

  addToInventory(player, reward, qty);
  addToCollectionLog(state, reward, qty);
  soundEngine.playLevelUpJingle();
  addChat(state, `🩸 THEATRE OF THORNS CONQUERED: Received ${qty}x ${getItem(reward).name}!`, "#FFD700");
}

export function addHitsplat(state: GameState, damage: number, x: number, y: number) {
  addHitMarker(state, damage, x, y);
}

export function startFightCaves(state: GameState) {
  changeZone(state, "ember_caves");
  addChat(state, "🌋 Entered the Emberkin Ember Caves! Prepare to fight waves of monsters.", "#FF3333");
}

export function exitFightCaves(state: GameState) {
  changeZone(state, "brindle_mainland");
  addChat(state, "Exited Fight Caves to Brindle Mainland.", "#00FF80");
}

export function crossWildernessDitch(state: GameState) {
  if (state.zoneId === "deep_emberwilds") {
    changeZone(state, "brindle_mainland");
    addChat(state, "Safely crossed back over the Wilderness Ditch.", "#00FF80");
  } else {
    changeZone(state, "deep_emberwilds");
    addChat(state, "⚠️ WARNING: Entered the Deep Wilderness! Bosses may attack!", "#FF3333");
  }
}

export function offerBonesAtPohAltar(state: GameState, boneId: string) {
  offerBonesAtCottageAltar(state, boneId);
}






